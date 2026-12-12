import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { Role, BookingStatus } from '@prisma/client';

@Injectable()
export class BookingService {
  constructor(private prisma: PrismaService) {}

  async createBooking(
    currentUser: { id: string; role: Role },
    dto: CreateBookingDto,
  ) {
    // If requester is ADMIN and passes dto.userId, book on behalf of that client; otherwise default to requester ID
    const userId =
      currentUser.role === Role.ADMIN && dto.userId
        ? dto.userId
        : currentUser.id;

    // Execute in a transaction with an explicit row lock (FOR UPDATE) to prevent race conditions & overbooking
    return this.prisma.$transaction(async (tx) => {
      // 1. Lock the class row for update
      const gymClasses = await tx.$queryRaw<any[]>`
        SELECT id, capacity, "startTime" FROM gym_classes WHERE id = ${dto.classId} FOR UPDATE
      `;

      if (!gymClasses || gymClasses.length === 0) {
        throw new NotFoundException(
          `Gym class with ID ${dto.classId} not found`,
        );
      }

      const gymClass = gymClasses[0];

      // Validate class start time
      if (new Date(gymClass.startTime) < new Date()) {
        throw new BadRequestException(
          'Cannot book a class that has already started or finished',
        );
      }

      // 2. Check if user exists and is a CLIENT
      const user = await tx.user.findUnique({
        where: { id: userId },
      });
      if (!user) {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }
      if (user.role !== Role.CLIENT) {
        throw new BadRequestException(
          'Bookings can only be created for CLIENT users',
        );
      }

      // 3. Check duplicate/existing booking
      const existingBooking = await tx.booking.findUnique({
        where: {
          userId_classId: {
            userId,
            classId: dto.classId,
          },
        },
      });

      if (existingBooking) {
        if (existingBooking.status === BookingStatus.CANCELLED) {
          // Check capacity first before reactivating
          const bookingsCount = await tx.booking.count({
            where: {
              classId: dto.classId,
              status: BookingStatus.CONFIRMED,
            },
          });

          if (bookingsCount >= gymClass.capacity) {
            throw new BadRequestException('Gym class is full');
          }

          // Reactivate booking
          return tx.booking.update({
            where: { id: existingBooking.id },
            data: { status: BookingStatus.CONFIRMED },
            include: {
              class: true,
              user: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          });
        }
        throw new BadRequestException('You have already booked this class');
      }

      // 4. Check capacity
      const bookingsCount = await tx.booking.count({
        where: {
          classId: dto.classId,
          status: BookingStatus.CONFIRMED,
        },
      });

      if (bookingsCount >= gymClass.capacity) {
        throw new BadRequestException('Gym class is full');
      }

      // 5. Create booking
      return tx.booking.create({
        data: {
          userId,
          classId: dto.classId,
          status: BookingStatus.CONFIRMED,
        },
        include: {
          class: true,
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });
    });
  }

  async getBookings(currentUser: { id: string; role: Role }) {
    const where: any = {};

    if (currentUser.role === Role.CLIENT) {
      where.userId = currentUser.id;
    } else if (currentUser.role === Role.TRAINER) {
      where.class = {
        trainerId: currentUser.id,
      };
    }

    return this.prisma.booking.findMany({
      where,
      include: {
        class: {
          include: {
            trainer: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getBookingById(id: string, currentUser: { id: string; role: Role }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        class: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }

    // Auth check
    if (currentUser.role === Role.CLIENT && booking.userId !== currentUser.id) {
      throw new ForbiddenException('You can only view your own bookings');
    }

    if (
      currentUser.role === Role.TRAINER &&
      booking.class.trainerId !== currentUser.id
    ) {
      throw new ForbiddenException(
        'You can only view bookings for your classes',
      );
    }

    return booking;
  }

  async cancelBooking(id: string, currentUser: { id: string; role: Role }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        class: true,
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }

    // Role check
    if (currentUser.role === Role.CLIENT && booking.userId !== currentUser.id) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }

    if (currentUser.role === Role.TRAINER) {
      throw new ForbiddenException('Trainers cannot cancel bookings');
    }

    // Business rule: Cannot cancel class that started or finished
    if (new Date(booking.class.startTime) < new Date()) {
      throw new BadRequestException(
        'Cannot cancel booking for a class that has already started',
      );
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Booking is already cancelled');
    }

    return this.prisma.booking.update({
      where: { id },
      data: {
        status: BookingStatus.CANCELLED,
      },
      include: {
        class: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  }
}
