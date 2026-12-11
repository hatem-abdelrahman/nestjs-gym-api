import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class UpdateGymClassDto {
  @ApiPropertyOptional({ example: 'Evening HIIT' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 'Updated session description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'trainer-uuid-here' })
  @IsString()
  @IsOptional()
  trainerId?: string;

  @ApiPropertyOptional({ example: '2026-12-20T18:00:00.000Z' })
  @IsDateString()
  @IsOptional()
  startTime?: string;

  @ApiPropertyOptional({ example: '2026-12-20T19:00:00.000Z' })
  @IsDateString()
  @IsOptional()
  endTime?: string;

  @ApiPropertyOptional({ minimum: 1, example: 20 })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;
}
