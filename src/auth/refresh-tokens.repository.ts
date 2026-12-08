import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, LessThanOrEqual, MoreThan } from 'typeorm';
import { RefreshToken } from './entities/refresh-token.entity.js';

@Injectable()
export class RefreshTokensRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /** Also removes the user's expired tokens, so the table does not grow. */
  async create(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    const tokens = this.dataSource.getRepository(RefreshToken);
    await tokens.delete({ userId, expiresAt: LessThanOrEqual(new Date()) });
    await tokens.insert({ userId, tokenHash, expiresAt });
  }

  /** The owner of a token that exists and has not expired. */
  async findUserId(tokenHash: string): Promise<string | null> {
    const token = await this.dataSource
      .getRepository(RefreshToken)
      .findOneBy({ tokenHash, expiresAt: MoreThan(new Date()) });
    return token?.userId ?? null;
  }

  async delete(tokenHash: string): Promise<void> {
    await this.dataSource.getRepository(RefreshToken).delete({ tokenHash });
  }
}
