import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { GuestSessionsRepository } from './guest-sessions.repository.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [UsersController],
  providers: [UsersService, UsersRepository, GuestSessionsRepository],
  exports: [UsersRepository, GuestSessionsRepository],
})
export class UsersModule {}
