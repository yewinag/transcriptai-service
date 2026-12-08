// npm run admin:create: asks for the admin's email and password. They are typed
// here rather than passed as arguments, so they stay out of the shell history.
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { DatabaseModule } from '../database.module.js';
import { createAdmin } from './create-admin.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
})
class AdminModule {}

// Prints questions but not what is typed while `hidden` is set.
let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const reader = createInterface({
  input: process.stdin,
  output,
  terminal: process.stdin.isTTY,
});
const lines = reader[Symbol.asyncIterator]();

async function ask(question: string, secret = false): Promise<string> {
  process.stdout.write(question);
  hidden = secret;
  const { value } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write('\n');
  return value ?? '';
}

const app = await NestFactory.createApplicationContext(AdminModule, {
  logger: ['error', 'warn'],
});
try {
  console.log(`Database: ${process.env.DB_NAME} on ${process.env.DB_HOST}`);
  const email = await ask('Admin email: ');
  const password = await ask('Password (8 or more characters): ', true);
  if ((await ask('Type the password again: ', true)) !== password) {
    throw new Error('Passwords do not match.');
  }
  const outcome = await createAdmin(app.get<DataSource>(getDataSourceToken()), {
    email,
    password,
  });
  console.log(
    {
      created: 'Admin account created.',
      promoted: 'The existing account is now the admin, with this password.',
      password_changed: 'The admin password has been changed.',
    }[outcome],
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  reader.close();
  await app.close();
}
