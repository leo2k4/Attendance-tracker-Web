import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { env, missingAuthEnv } from '../config/env.js';
import { prisma } from '../config/db.js';
import { detectRole, TEST_TEACHER_EMAILS } from '../utils/detectRole.js';

const google = new OAuth2Client();

export async function googleLogin(req, res) {
  const idToken = req.body?.id_token;
  if (typeof idToken !== 'string' || !idToken.trim()) {
    throw Object.assign(new Error('Thiếu id_token'), { status: 400 });
  }
  if (missingAuthEnv.length) {
    throw new Error('Missing environment variables: ' + missingAuthEnv.join(', '));
  }

  let profile;
  try {
    const ticket = await google.verifyIdToken({ idToken, audience: env.googleClientId });
    profile = ticket.getPayload();
  } catch {
    throw Object.assign(new Error('Token Google không hợp lệ'), { status: 401 });
  }
  if (!profile?.email_verified || !profile.email) {
    throw Object.assign(new Error('Google chưa xác minh email này'), { status: 403 });
  }
  const email = profile.email.toLowerCase();
  const isTestTeacher = TEST_TEACHER_EMAILS.includes(email);
  const role = detectRole(email);
  if (!isTestTeacher && profile.hd?.toLowerCase() !== 'ictu.edu.vn') {
    throw Object.assign(new Error('Cần dùng tài khoản Google Workspace ICTU'), { status: 403 });
  }
  const fullName = profile.name || email.split('@')[0];
  const user = await prisma.user.upsert({
    where: { email },
    create: { email, fullName, role },
    update: { fullName, role },
    select: { id: true, email: true, fullName: true, role: true, createdAt: true },
  });
  const token = jwt.sign({ id: user.id, role, email }, env.jwtSecret, { algorithm: 'HS256', expiresIn: '1d' });
  res.json({ success: true, data: { token, role, user } });
}

export async function me(req, res) {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) throw Object.assign(new Error('Tài khoản không còn tồn tại'), { status: 401 });
  res.json({ success: true, data: user });
}
