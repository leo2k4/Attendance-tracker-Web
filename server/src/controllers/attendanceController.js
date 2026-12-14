import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { prisma } from '../config/db.js';
import { verifyToken } from '../services/qrService.js';
import { distanceMeters } from '../services/geoService.js';

const directory = fileURLToPath(new URL('../../uploads/attendance/', import.meta.url));
const fail = (status, message) => Object.assign(new Error(message), { status });
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

async function sessionFor(req) {
  if (!uuid.test(req.params.id)) throw fail(400, 'ID buổi học không hợp lệ');
  const classFilter = req.user.role === 'teacher'
    ? { teacherId: req.user.id }
    : { members: { some: { studentId: req.user.id } } };
  const session = await prisma.session.findFirst({ where: { id: req.params.id, class: classFilter } });
  if (!session) throw fail(404, 'Không tìm thấy buổi học');
  return session;
}

export async function checkin(req, res) {
  const session = await sessionFor(req);
  if (session.status !== 'open') throw fail(400, 'Buổi học chưa mở điểm danh');
  if (!verifyToken(session.qrSecret, req.body?.qr_token)) throw fail(400, 'Mã QR không hợp lệ hoặc đã hết hạn');
  const [latitude, longitude, accuracyMeters] = ['lat', 'lng', 'accuracy'].map((key) => {
    const value = req.body[key];
    return typeof value === 'string' && value.trim() ? Number(value) : NaN;
  });
  if (![latitude, longitude, accuracyMeters].every(Number.isFinite) ||
      Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || accuracyMeters < 0) {
    throw fail(400, 'Dữ liệu GPS không hợp lệ');
  }
  const distance = distanceMeters(latitude, longitude, Number(session.latitude), Number(session.longitude));
  if (process.env.CHECKIN_DEBUG === 'true') {
    console.debug('Check-in GPS', { latitude, longitude, classLatitude: Number(session.latitude),
      classLongitude: Number(session.longitude), distanceMeters: distance });
  }
  if (distance > session.radiusMeters) {
    throw Object.assign(fail(400, `Bạn đang ở ngoài phạm vi lớp học (cách ${distance} mét, bán kính cho phép ${session.radiusMeters}m)`),
      { data: { distance_meters: distance, radius_meters: session.radiusMeters } });
  }
  const key = { sessionId: session.id, studentId: req.user.id };
  if (await prisma.attendance.findUnique({ where: { sessionId_studentId: key } })) {
    throw fail(400, 'Bạn đã điểm danh');
  }
  const file = req.file;
  const jpeg = file?.mimetype === 'image/jpeg' && file.buffer.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'));
  const png = file?.mimetype === 'image/png' && file.buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  if (!jpeg && !png) throw fail(400, 'Ảnh điểm danh phải là JPG hoặc PNG');
  const filename = randomUUID() + (jpeg ? '.jpg' : '.png');
  const path = join(directory, filename);
  await mkdir(directory, { recursive: true });
  await writeFile(path, file.buffer, { flag: 'wx' });
  try {
    const data = await prisma.attendance.create({ data: {
      ...key, latitude, longitude, accuracyMeters, distanceMeters: distance, checkedAt: new Date(),
      ipAddress: req.ip ?? '', note: '', photoUrl: filename, status: 'present',
    } });
    res.status(201).json({ success: true, data: { id: data.id, status: data.status } });
  } catch (error) {
    await unlink(path).catch(console.error);
    if (error.code === 'P2002') throw fail(400, 'Bạn đã điểm danh');
    throw error;
  }
}

export async function listAttendance(req, res) {
  const session = await sessionFor(req);
  const [members, records] = await Promise.all([
    prisma.classMember.findMany({ where: { classId: session.classId }, orderBy: { studentCode: 'asc' },
      select: { id: true, studentId: true, studentCode: true, fullName: true } }),
    prisma.attendance.findMany({ where: { sessionId: session.id },
      select: { id: true, studentId: true, status: true, checkedAt: true, photoUrl: true, distanceMeters: true } }),
  ]);
  const byStudent = new Map(records.map((record) => [record.studentId, record]));
  const attended = [];
  const not_attended = [];
  for (const member of members) {
    const record = byStudent.get(member.studentId);
    if (!record || record.status === 'absent') {
      not_attended.push({ ...member, status: record?.status ?? 'pending' });
      continue;
    }
    attended.push({ ...member, status: record.status, checked_at: record.checkedAt,
      distance_meters: Number(record.distanceMeters),
      photo_url: record.photoUrl ? '/sessions/' + session.id + '/attendance/' + record.id + '/photo' : null });
  }
  res.json({ success: true, data: { attended, not_attended } });
}

export async function manualAttendance(req, res) {
  const session = await sessionFor(req);
  const studentId = req.body?.student_id;
  if (!uuid.test(studentId)) throw fail(400, 'Sinh viên cần tham gia lớp trước');
  const member = await prisma.classMember.findFirst({ where: { classId: session.classId, studentId } });
  if (!member) throw fail(404, 'Sinh viên chưa tham gia lớp');
  const key = { sessionId: session.id, studentId };
  const checkedAt = new Date();
  await prisma.attendance.upsert({
    where: { sessionId_studentId: key },
    create: { ...key, checkedAt, status: 'manual', note: '', ipAddress: req.ip ?? '',
      latitude: session.latitude, longitude: session.longitude, accuracyMeters: 0, distanceMeters: 0 },
    update: { status: 'manual' },
  });
  res.json({ success: true });
}

export async function attendancePhoto(req, res) {
  const session = await sessionFor(req);
  if (!uuid.test(req.params.recordId)) throw fail(404, 'Không tìm thấy ảnh');
  const record = await prisma.attendance.findFirst({ where: { id: req.params.recordId, sessionId: session.id } });
  if (!/^[a-f\d-]+\.(jpg|png)$/.test(record?.photoUrl ?? '')) throw fail(404, 'Không tìm thấy ảnh');
  res.set('Cache-Control', 'private, no-store').sendFile(record.photoUrl, { root: directory });
}
