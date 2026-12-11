import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({ example: 'class-uuid-here' })
  @IsString()
  @IsNotEmpty()
  classId: string;

  @ApiPropertyOptional({
    description: 'Optional user ID (Admin override)',
    example: 'user-uuid-here',
  })
  @IsString()
  @IsOptional()
  userId?: string;
}
