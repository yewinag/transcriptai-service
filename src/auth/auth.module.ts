import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RefreshTokensRepository } from './refresh-tokens.repository.js';
import { OptionalJwtGuard } from './optional-jwt.guard.js';
import { jwtOptions } from './jwt.config.js';

@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        jwtOptions(config.get<string>('JWT_SECRET')),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    RefreshTokensRepository,
    JwtAuthGuard,
    OptionalJwtGuard,
  ],
  exports: [JwtModule, JwtAuthGuard, OptionalJwtGuard],
})
export class AuthModule {}
