import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

export const env = {
  jwtSecret: process.env.JWT_SECRET || process.env.SECRET_KEY,
  testTeacherEmail: process.env.TEST_TEACHER_EMAIL?.trim().toLowerCase(),
  port: Number(process.env.PORT || 3000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
