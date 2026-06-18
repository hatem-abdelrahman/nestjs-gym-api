import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { Roles } from '../auth/decorator/roles.decorator';
import { JwtAuthGuard } from '../auth/guard/jwt.guard';
import { RolesGuard } from '../auth/guard/roles.guard';
import { CreateGymClassDto, UpdateGymClassDto } from './dto';
import { GymClassService } from './gym-class.service';

@UseGuards(JwtAuthGuard)
@Controller('gym-classes')
export class GymClassController {
  constructor(private gymClassService: GymClassService) {}

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Post()
  createClass(@Body() dto: CreateGymClassDto) {
    return this.gymClassService.createClass(dto);
  }

  @Get()
  getClasses(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('trainerId') trainerId?: string,
  ) {
    return this.gymClassService.getClasses({ startDate, endDate, trainerId });
  }

  @Get(':id')
  getClassById(@Param('id') id: string) {
    return this.gymClassService.getClassById(id);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.TRAINER)
  @Patch(':id')
  updateClass(
    @Param('id') id: string,
    @GetUser() currentUser: { id: string; role: Role },
    @Body() dto: UpdateGymClassDto,
  ) {
    return this.gymClassService.updateClass(id, currentUser, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Delete(':id')
  deleteClass(@Param('id') id: string) {
    return this.gymClassService.deleteClass(id);
  }
}
