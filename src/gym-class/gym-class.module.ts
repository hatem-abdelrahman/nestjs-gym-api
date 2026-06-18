import { Module } from '@nestjs/common';
import { GymClassController } from './gym-class.controller';
import { GymClassService } from './gym-class.service';

@Module({
  controllers: [GymClassController],
  providers: [GymClassService],
})
export class GymClassModule {}
