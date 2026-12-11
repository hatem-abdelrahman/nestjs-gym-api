import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { Roles } from '../auth/decorator/roles.decorator';
import { JwtAuthGuard } from '../auth/guard/jwt.guard';
import { RolesGuard } from '../auth/guard/roles.guard';
import { CreateGymClassDto, UpdateGymClassDto } from './dto';
import { GymClassService } from './gym-class.service';

@ApiTags('Gym Classes')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('gym-classes')
export class GymClassController {
  constructor(private gymClassService: GymClassService) {}

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a new gym class (Admin only)' })
  createClass(@Body() dto: CreateGymClassDto) {
    return this.gymClassService.createClass(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List gym classes with optional date/trainer filters',
  })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiQuery({ name: 'trainerId', required: false, type: String })
  getClasses(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('trainerId') trainerId?: string,
  ) {
    return this.gymClassService.getClasses({ startDate, endDate, trainerId });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single gym class by ID' })
  getClassById(@Param('id') id: string) {
    return this.gymClassService.getClassById(id);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.TRAINER)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a gym class (Admin or assigned Trainer)' })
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
  @ApiOperation({ summary: 'Delete a gym class (Admin only)' })
  deleteClass(@Param('id') id: string) {
    return this.gymClassService.deleteClass(id);
  }
}
