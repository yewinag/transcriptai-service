import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { Public } from './security/api-key.guard.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Open, so a hosting service can check that the app is up.
  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
