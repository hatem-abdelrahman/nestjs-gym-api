import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  // Base application health check service
  getHello(): string {
    return 'Hello World!';
  }
}
