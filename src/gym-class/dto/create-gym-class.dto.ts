import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateGymClassDto {
  @ApiProperty({ example: 'Morning HIIT' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'High-intensity interval training session' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'trainer-uuid-here' })
  @IsString()
  @IsNotEmpty()
  trainerId: string;

  @ApiProperty({ example: '2026-12-20T09:00:00.000Z' })
  @IsDateString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ example: '2026-12-20T10:00:00.000Z' })
  @IsDateString()
  @IsNotEmpty()
  endTime: string;

  @ApiProperty({ minimum: 1, example: 15 })
  @IsInt()
  @Min(1)
  capacity: number;
}
