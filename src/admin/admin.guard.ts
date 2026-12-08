import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { UsersRepository } from '../users/users.repository.js';

/** Only for routes behind JwtAuthGuard: allows super admins (role 'admin') only. Checked on every request. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly users: UsersRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { userId } = context.switchToHttp().getRequest<Request & { userId?: string }>();
    if (!userId) throw new UnauthorizedException('Please log in.');

    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('Please log in again.');
    if (user.role !== 'admin') throw new ForbiddenException('Admin access required.');
    return true;
  }
}
