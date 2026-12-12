import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGymClassDto, UpdateGymClassDto } from './dto';
import { Role } from '@prisma/client';

@Injectable()
export class GymClassService {
  constructor(private prisma: PrismaService) {}

  async createClass(dto: CreateGymClassDto) {
    // Verify assigned user exists and has TRAINER or ADMIN role
    const trainer = await this.prisma.user.findUnique({
      where: { id: dto.trainerId },
    });
    if (!trainer) {
      throw new NotFoundException('Trainer not found');
    }
    if (trainer.role !== Role.TRAINER && trainer.role !== Role.ADMIN) {
      throw new BadRequestException('Assigned user must be a TRAINER or ADMIN');
    }

    // Ensure end time is strictly after start time
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);
    if (end <= start) {
      throw new BadRequestException('End time must be after start time');
    }

    return this.prisma.gymClass.create({
      data: {
        name: dto.name,
        description: dto.description,
        trainerId: dto.trainerId,
        startTime: start,
        endTime: end,
        capacity: dto.capacity,
      },
    });
  }

  async getClasses(filters: {
    startDate?: string;
    endDate?: string;
    trainerId?: string;
  }) {
    const where: any = {};

    // Build dynamic query filters
    if (filters.trainerId) {
      where.trainerId = filters.trainerId;
    }

    if (filters.startDate || filters.endDate) {
      where.startTime = {};
      if (filters.startDate) {
        where.startTime.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.startTime.lte = new Date(filters.endDate);
      }
    }

    // Include trainer profile (excluding hash) and count of active bookings
    return this.prisma.gymClass.findMany({
      where,
      include: {
        trainer: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        _count: {
          select: { bookings: true },
        },
      },
      orderBy: {
        startTime: 'asc',
      },
    });
  }

  async getClassById(id: string) {
    const gymClass = await this.prisma.gymClass.findUnique({
      where: { id },
      include: {
        trainer: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        _count: {
          select: { bookings: true },
        },
      },
    });

    if (!gymClass) {
      throw new NotFoundException(`Gym class with ID ${id} not found`);
    }

    return gymClass;
  }

  async updateClass(
    id: string,
    currentUser: { id: string; role: Role },
    dto: UpdateGymClassDto,
  ) {
    const gymClass = await this.prisma.gymClass.findUnique({
      where: { id },
      include: {
        _count: {
          select: { bookings: true },
        },
      },
    });

    if (!gymClass) {
      throw new NotFoundException(`Gym class with ID ${id} not found`);
    }

    // Trainers can only update classes assigned to them
    if (
      currentUser.role === Role.TRAINER &&
      gymClass.trainerId !== currentUser.id
    ) {
      throw new ForbiddenException(
        'You can only update classes assigned to you',
      );
    }

    const dataToUpdate: any = {};

    if (dto.name !== undefined) dataToUpdate.name = dto.name;
    if (dto.description !== undefined)
      dataToUpdate.description = dto.description;

    // Validate new trainer role if trainerId is being changed
    if (dto.trainerId !== undefined && dto.trainerId !== gymClass.trainerId) {
      const trainer = await this.prisma.user.findUnique({
        where: { id: dto.trainerId },
      });
      if (!trainer) {
        throw new NotFoundException('Trainer not found');
      }
      if (trainer.role !== Role.TRAINER && trainer.role !== Role.ADMIN) {
        throw new BadRequestException(
          'Assigned user must be a TRAINER or ADMIN',
        );
      }
      dataToUpdate.trainerId = dto.trainerId;
    }

    // Validate updated start/end times
    const start = dto.startTime ? new Date(dto.startTime) : gymClass.startTime;
    const end = dto.endTime ? new Date(dto.endTime) : gymClass.endTime;
    if (dto.startTime || dto.endTime) {
      if (end <= start) {
        throw new BadRequestException('End time must be after start time');
      }
      if (dto.startTime) dataToUpdate.startTime = start;
      if (dto.endTime) dataToUpdate.endTime = end;
    }

    // Prevent reducing capacity below current active bookings count
    if (dto.capacity !== undefined) {
      if (dto.capacity < gymClass._count.bookings) {
        throw new BadRequestException(
          `Capacity cannot be reduced below current bookings (${gymClass._count.bookings})`,
        );
      }
      dataToUpdate.capacity = dto.capacity;
    }

    return this.prisma.gymClass.update({
      where: { id },
      data: dataToUpdate,
    });
  }

  async deleteClass(id: string) {
    const gymClass = await this.prisma.gymClass.findUnique({
      where: { id },
    });

    if (!gymClass) {
      throw new NotFoundException(`Gym class with ID ${id} not found`);
    }

    return this.prisma.gymClass.delete({
      where: { id },
    });
  }
}
