import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiSecurity, ApiTags } from '@nestjs/swagger';
import type { PublicUser } from '../users/users.repository.js';
import { AuthService, type Session } from './auth.service.js';
import { JwtAuthGuard, UserId } from './jwt-auth.guard.js';

// Describes the request bodies for /docs.
const bodyOf = (...names: string[]) => ({
  schema: {
    type: 'object' as const,
    required: names,
    properties: Object.fromEntries(
      names.map((name) => [name, { type: 'string' }]),
    ),
  },
});

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiBody(bodyOf('email', 'password', 'confirmPassword'))
  register(@Body() body: unknown): Promise<Session> {
    return this.authService.register(body);
  }

  @Post('login')
  @HttpCode(200)
  @ApiBody(bodyOf('email', 'password'))
  login(@Body() body: unknown): Promise<Session> {
    return this.authService.login(body);
  }

  @Post('google')
  @HttpCode(200)
  @ApiBody(bodyOf('idToken'))
  googleSignIn(@Body() body: unknown): Promise<Session> {
    return this.authService.googleSignIn(body);
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiBody(bodyOf('refreshToken'))
  refresh(@Body() body: unknown): Promise<{ token: string }> {
    return this.authService.refresh(body);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiBody(bodyOf('refreshToken'))
  logout(@Body() body: unknown): Promise<void> {
    return this.authService.logout(body);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiSecurity({ api_key: [], bearer: [] })
  @ApiBearerAuth()
  me(@UserId() userId: string): Promise<PublicUser> {
    return this.authService.getUser(userId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiSecurity({ api_key: [], bearer: [] })
  @ApiBearerAuth()
  @ApiBody(bodyOf('name'))
  updateMe(
    @UserId() userId: string,
    @Body() body: unknown,
  ): Promise<PublicUser> {
    return this.authService.updateName(userId, body);
  }
}
