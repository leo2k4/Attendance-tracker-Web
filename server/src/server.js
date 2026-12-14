import { app } from './app.js';
import { startAttendanceRetention } from './services/attendanceRetention.js';
import { env, missingAuthEnv } from './config/env.js';

const missingEnv = [...missingAuthEnv];
if (!process.env.DATABASE_URL?.trim()) missingEnv.push('DATABASE_URL');
if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_URL?.trim()) missingEnv.push('CLIENT_URL');
if (missingEnv.length) console.warn('[config] Missing environment variables:', missingEnv.join(', '));

app.listen(env.port, '0.0.0.0', () => {
  startAttendanceRetention();
  console.log(`API đang chạy tại http://localhost:${env.port}`);
});
