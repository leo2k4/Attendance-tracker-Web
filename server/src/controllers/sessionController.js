import { randomBytes } from 'node:crypto';
import { prisma } from '../config/db.js';
import { logNotificationError, notifyClassStudents } from '../services/notificationService.js';
import { matchPeriodTime } from '../utils/schedule.js';
import { generateToken, getExpiresAt } from '../services/qrService.js';

const publicFields = { id: true, classId: true, title: true, sessionDate: true, startTime: true,
  endTime: true, latitude: true, longitude: true, radiusMeters: true, status: true };
const fail = (status, message) => Object.assign(new Error(message), { status });

function idFrom(req) {
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(req.params.id)) {
    throw fail(400, 'ID không hợp lệ');
  }
  return req.params.id;
}

function classAccess(user) {
  return user.role === 'teacher' ? { teacherId: user.id } : { members: { some: { studentId: user.id } } };
}

async function accessibleClass(req) {
  const id = idFrom(req);
  const item = await prisma.class.findFirst({ where: { id, ...classAccess(req.user) }, select: { id: true } });
  if (!item) throw fail(404, 'Không tìm thấy lớp');
  return item.id;
}

export async function createSession(req, res) {
  const classId = await accessibleClass(req);
  const { title, session_date, start_time, end_time, lat, lng, latitude = lat, longitude = lng,
    radius_meters = 80 } = req.body ?? {};
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90
      || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw fail(400, 'Cần cung cấp vĩ độ và kinh độ hợp lệ cho buổi học');
  }
  const date = typeof session_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(session_date)
    ? new Date(session_date + 'T00:00:00Z') : new Date(NaN);
  const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 200
      || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== session_date
      || ![start_time, end_time].every((time) => typeof time === 'string' && timePattern.test(time))) {
    throw fail(400, 'Tiêu đề, ngày hoặc giờ buổi học không hợp lệ');
  }
  const asTime = (time) => new Date('1970-01-01T' + (time.length === 5 ? time + ':00' : time) + 'Z');
  const startTime = asTime(start_time);
  const endTime = asTime(end_time);
  if (endTime <= startTime
      || !Number.isInteger(radius_meters) || radius_meters < 1 || radius_meters > 2147483647) {
    throw fail(400, 'Giờ kết thúc hoặc bán kính không hợp lệ');
  }
  const data = await prisma.session.create({
    data: { classId, title: title.trim(), sessionDate: date, startTime, endTime, latitude,
      longitude, radiusMeters: radius_meters, qrSecret: randomBytes(32).toString('hex'), status: 'closed' },
    select: publicFields,
  });
  res.status(201).json({ success: true, data });
}

export async function listSessions(req, res) {
  const classId = await accessibleClass(req);
  const data = await prisma.session.findMany({
    where: { classId }, orderBy: [{ sessionDate: 'asc' }, { startTime: 'asc' }], select: publicFields,
  });
  res.json({ success: true, data });
}

async function findSession(req, select) {
  const data = await prisma.session.findFirst({
    where: { id: idFrom(req), class: classAccess(req.user) }, select,
  });
  if (!data) throw fail(404, 'Không tìm thấy buổi học');
  return data;
}

export async function getSession(req, res) {
  const data = await findSession(req, publicFields);
  const start = data.startTime.toISOString().slice(11, 16);
  const end = data.endTime.toISOString().slice(11, 16);
  res.json({ success: true, data: { ...data, periodTime: matchPeriodTime(start, end) } });
}

export function setSessionStatus(status) {
  return async (req, res) => {
    const where = { id: idFrom(req), class: { teacherId: req.user.id } };
    const { data, changed } = await prisma.$transaction(async (tx) => {
      const { count } = await tx.session.updateMany({
        where: { ...where, status: { not: status } },
        data: status === 'open' ? { status, openedAt: new Date() } : { status },
      });
      const data = await tx.session.findFirstOrThrow({ where, select: publicFields });
      return { data, changed: count > 0 };
    });
    if (status === 'open' && changed) {
      await notifyClassStudents('Đã mở điểm danh', data.title, 'class',
        { class_id: data.classId, session_id: data.id }).catch(logNotificationError);
    }
    res.json({ success: true, data });
  };
}

export async function getSessionQr(req, res) {
  const { qrSecret, status } = await findSession(req, { qrSecret: true, status: true });
  if (status !== 'open') throw fail(409, 'Buổi học chưa mở điểm danh');
  const now = Date.now();
  const expiresAt = getExpiresAt(now);
  res.set('Cache-Control', 'no-store').json({ success: true, data: {
    token: generateToken(qrSecret, now),
    expires_at: expiresAt,
    seconds_left: Math.ceil((expiresAt.getTime() - now) / 1000),
  } });
}
