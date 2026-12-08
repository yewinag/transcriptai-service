import type { DataSource } from 'typeorm';
import { RefreshToken } from '../../auth/entities/refresh-token.entity.js';
import { parseRegistration } from '../../auth/functions/credentials.js';
import { hashPassword } from '../../auth/functions/password.js';
import { User } from '../../users/entities/user.entity.js';

export type AdminOutcome = 'created' | 'promoted' | 'password_changed';

/**
 * Makes this email a super admin with this password. Any number of super admins
 * is allowed. An account that already has the email is taken over: its password
 * is replaced and it is signed out everywhere, because emails are not verified
 * and anyone could have registered it first.
 */
export async function createAdmin(
  dataSource: DataSource,
  input: { email: string; password: string },
): Promise<AdminOutcome> {
  const { email, password } = parseRegistration({
    ...input,
    confirmPassword: input.password,
  });
  const passwordHash = await hashPassword(password);

  return dataSource.transaction(async (manager) => {
    const users = manager.getRepository(User);
    const existing = await users.findOneBy({ email });
    const id = existing
      ? existing.id
      : String(
          (await users.insert({ email, passwordHash, name: 'Admin' }))
            .identifiers[0].id,
        );
    await users.update({ id }, { role: 'admin', passwordHash });
    await manager.delete(RefreshToken, { userId: id });

    if (!existing) return 'created';
    return existing.role === 'admin' ? 'password_changed' : 'promoted';
  });
}
