import { hashPassword, verifyPassword } from './password.js';

describe('password hashing', () => {
  it('accepts the right password and rejects a wrong one', async () => {
    const stored = await hashPassword('correct horse');

    expect(stored).toMatch(/^scrypt\$32768\$8\$3\$/);
    expect(stored).not.toContain('correct horse');
    expect(await verifyPassword('correct horse', stored)).toBe(true);
    expect(await verifyPassword('correct horsf', stored)).toBe(false);
  });

  it('salts every hash differently', async () => {
    expect(await hashPassword('same password')).not.toBe(
      await hashPassword('same password'),
    );
  });

  it('treats the same characters typed differently as equal', async () => {
    const stored = await hashPassword('café password');

    expect(await verifyPassword('café password', stored)).toBe(true);
  });

  it('rejects a stored value in another format', async () => {
    expect(await verifyPassword('anything', 'plain-text')).toBe(false);
  });
});
