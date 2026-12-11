import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { Roles } from '../auth/decorator/roles.decorator';
import { JwtAuthGuard } from '../auth/guard/jwt.guard';
import { RolesGuard } from '../auth/guard/roles.guard';
import { BookingService } from './booking.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@ApiTags('Bookings')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('bookings')
export class BookingController {
  constructor(private bookingService: BookingService) {}

  @UseGuards(RolesGuard)
  @Roles(Role.CLIENT, Role.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Book a slot in a gym class (concurrency-safe)' })
  createBooking(
    @GetUser() currentUser: { id: string; role: Role },
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingService.createBooking(currentUser, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List bookings (filtered by current user role)' })
  getBookings(@GetUser() currentUser: { id: string; role: Role }) {
    return this.bookingService.getBookings(currentUser);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a booking by ID' })
  getBookingById(
    @Param('id') id: string,
    @GetUser() currentUser: { id: string; role: Role },
  ) {
    return this.bookingService.getBookingById(id, currentUser);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.CLIENT, Role.ADMIN)
  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel an existing booking' })
  cancelBooking(
    @Param('id') id: string,
    @GetUser() currentUser: { id: string; role: Role },
  ) {
    return this.bookingService.cancelBooking(id, currentUser);
  }
}
