import { randomInt } from 'node:crypto';
import { prisma } from '../config/db.js';
import { mapColumns, maxColumns, maxRows, parseFile, studentCodePattern } from '../services/importService.js';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function fail(status, message) {
  return Object.assign(new Error(message), { status });
}

function classData(body, updating = false) {
  const data = {};
  if (body.faculty !== undefined) {
    if (typeof body.faculty !== 'string' || body.faculty.trim().length > 100) throw fail(400, 'Khoa không hợp lệ');
    data.faculty = body.faculty.trim() || null;
  }
  for (const field of ['name', 'subject']) {
    if (updating && body[field] === undefined) continue;
    if (typeof body[field] !== 'string' || !body[field].trim() || body[field].trim().length > 200) {
      throw fail(400, 'Tên lớp và môn học phải dài từ 1 đến 200 ký tự');
    }
    data[field] = body[field].trim();
  }
  if (body.total_sessions !== undefined) {
    const count = body.total_sessions;
    if (!Number.isInteger(count) || count < 1 || count > 2147483647) {
      throw fail(400, 'Số buổi phải là số nguyên dương hợp lệ');
    }
    data.totalSessions = count;
  }
  if (!Object.keys(data).length) throw fail(400, 'Thiếu thông tin cập nhật');
  return data;
}

function visibleTo(user) {
  return user.role === 'teacher'
    ? { teacherId: user.id }
    : { members: { some: { studentId: user.id } } };
}

function classId(req) {
  const { id } = req.params;
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) {
    throw fail(400, 'ID lớp không hợp lệ');
  }
  return id;
}

export async function requireClassOwner(req, _res, next) {
  const id = classId(req);
  const item = await prisma.class.findFirst({
    where: { id, teacherId: req.user.id },
    select: { id: true },
  });
  if (!item) throw fail(404, 'Không tìm thấy lớp');
  req.rosterClassId = id;
  next();
}

function memberWhere(req) {
  const id = req.params.memberId;
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) throw fail(400, 'ID thành viên không hợp lệ');
  return { id, classId: req.rosterClassId };
}

export async function saveMember(req, res) {
  const { studentCode, fullName, email } = req.body ?? {};
  if (typeof studentCode !== 'string' || !studentCodePattern.test(studentCode.trim()) ||
      typeof fullName !== 'string' || !fullName.trim() || fullName.trim().length > 200 ||
      typeof email !== 'string' || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw fail(400, 'MSSV, họ tên hoặc email không hợp lệ');
  }
  const data = { studentCode: studentCode.trim().toLowerCase(), fullName: fullName.trim(), email: email.trim().toLowerCase() };
  try {
    const row = req.params.memberId
      ? await prisma.classMember.update({ where: memberWhere(req), data })
      : await prisma.classMember.create({ data: { ...data, classId: req.rosterClassId } });
    res.status(req.params.memberId ? 200 : 201).json({ success: true, data: row });
  } catch (error) {
    if (error.code === 'P2002') throw fail(409, 'MSSV đã tồn tại trong lớp');
    throw error;
  }
}

export async function deleteMember(req, res) {
  // Thu hồi quyền thành viên, giữ lịch sử điểm danh và bài nộp theo tài khoản.
  await prisma.classMember.delete({ where: memberWhere(req) });
  res.json({ success: true });
}

export function previewImport(req, res) {
  if (!req.file) throw fail(400, 'Thiếu tệp danh sách sinh viên');
  const { headers, rows } = parseFile(req.file.buffer, req.file.mimetype, req.file.originalname);
  res.json({ success: true, data: { headers, mapping: mapColumns(headers), sample_rows: rows.slice(0, 5), rows } });
}

export async function confirmImport(req, res) {
  const { mapping, rows } = req.body ?? {};
  const columns = [mapping?.full_name, mapping?.student_code, mapping?.email, mapping?.dob];
  const selected = columns.filter((index) => index !== undefined);
  if (columns[0] === undefined || columns[1] === undefined
      || !selected.every((index) => Number.isInteger(index) && index >= 0 && index < maxColumns)
      || new Set(selected).size !== selected.length) {
    throw fail(400, 'Chọn cột Họ tên và MSSV, mỗi trường dùng một cột riêng');
  }
  if (!Array.isArray(rows) || !rows.length || rows.length > maxRows) {
    throw fail(400, 'Danh sách cần từ 1 đến 5.000 dòng');
  }

  const valid = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length > maxColumns) continue;
    const [fullName, studentCode, sourceEmail, dob] = columns.map((index) =>
      typeof row[index] === 'string' ? row[index].trim() : '');
    const email = sourceEmail || `${studentCode}@ictu.edu.vn`;
    if (!fullName || fullName.length > 200 || !studentCodePattern.test(studentCode) || dob.length > 32
        || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
    valid.push({
      classId: req.rosterClassId, fullName, studentCode: studentCode.toLowerCase(), email: email.toLowerCase(),
      dateOfBirth: dob || null,
    });
  }
  const { count } = valid.length
    ? await prisma.classMember.createMany({ data: valid, skipDuplicates: true })
    : { count: 0 };
  res.json({ success: true, data: { imported: count, failed: rows.length - valid.length, skipped: valid.length - count } });
}

export async function getMembers(req, res, next) {
  try {
    const id = classId(req);
    const item = await prisma.class.findFirst({
      where: { id, teacherId: req.user.id },
      select: {
        members: {
          orderBy: { studentCode: 'asc' },
          select: { id: true, studentCode: true, fullName: true, email: true, dateOfBirth: true, studentId: true },
        },
      },
    });
    if (!item) return next(fail(404, 'Không tìm thấy lớp'));
    const data = item.members.map(({ studentId, ...member }) => ({
      ...member,
      status: studentId ? 'Đã vào lớp' : 'Chưa vào lớp',
    }));
    res.json({ success: true, data });
  } catch (err) {
    console.error('getMembers error:', err);
    next(err);
  }
}

export async function getClassStats(req, res) {
  const item = await prisma.class.findUniqueOrThrow({
    where: { id: req.rosterClassId },
    select: {
      totalSessions: true,
      members: { orderBy: { studentCode: 'asc' }, select: { id: true, studentId: true, fullName: true, studentCode: true } },
      sessions: {
        where: { OR: [{ openedAt: { not: null } }, { status: 'open' }, { attendance: { some: {} } }] },
        select: { attendance: { where: { status: { in: ['present', 'late', 'manual', 'no_photo'] } }, select: { studentId: true } } },
      },
    },
  });
  const sessionsOpened = item.sessions.length;
  const counts = new Map();
  for (const session of item.sessions) {
    for (const { studentId } of session.attendance) counts.set(studentId, (counts.get(studentId) ?? 0) + 1);
  }
  const students = item.members.map((member) => {
    const attended = counts.get(member.studentId) ?? 0;
    return {
      id: member.id, full_name: member.fullName, student_code: member.studentCode,
      attended, absent: sessionsOpened - attended, rate: sessionsOpened ? attended / sessionsOpened : 0,
    };
  });
  const average = students.length ? students.reduce((sum, student) => sum + student.rate, 0) / students.length : 0;
  res.json({ success: true, data: {
    total_sessions: item.totalSessions, sessions_opened: sessionsOpened, avg_attendance_rate: average, students,
  } });
}

export async function createClass(req, res, next) {
  try {
    const data = classData(req.body ?? {});
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const classCode = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
      try {
        const item = await prisma.class.create({ data: { ...data, classCode, teacherId: req.user.id } });
        return res.status(201).json({ success: true, data: item });
      } catch (error) {
        if (error.code !== 'P2002') throw error;
      }
    }
    throw fail(503, 'Chưa tạo được mã lớp, vui lòng thử lại');
  } catch (err) {
    if ((err.status ?? 500) >= 500) console.error('createClass error:', err);
    next(err);
  }
}

export async function listClasses(req, res) {
  res.set('Cache-Control', 'private, no-store');
  const items = await prisma.class.findMany({ where: visibleTo(req.user), orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { members: true } },
      teacher: { select: { fullName: true } },
      assignments: {
        where: { deadline: { gte: new Date() },
          ...(req.user.role === 'student' && { submissions: { none: { studentId: req.user.id } } }) },
        orderBy: { deadline: 'asc' }, take: 5, select: { id: true, title: true, deadline: true },
      },
    } });
  res.json({ success: true, data: items });
}

export async function getClass(req, res) {
  const item = await prisma.class.findFirst({ where: { id: classId(req), ...visibleTo(req.user) } });
  if (!item) throw fail(404, 'Không tìm thấy lớp');
  res.json({ success: true, data: item });
}

export async function updateClass(req, res) {
  const where = { id: classId(req), teacherId: req.user.id };
  const data = classData(req.body ?? {}, true);
  const item = await prisma.class.update({ where, data });
  res.json({ success: true, data: item });
}

export async function deleteClass(req, res) {
  await prisma.class.delete({ where: { id: classId(req), teacherId: req.user.id } });
  res.json({ success: true, message: 'Đã xóa lớp' });
}

export async function joinClass(req, res) {
  const input = req.body?.class_code;
  const classCode = typeof input === 'string' ? input.trim().toUpperCase() : '';
  if (!/^[A-Z0-9]{6}$/.test(classCode)) throw fail(400, 'Mã lớp phải gồm 6 chữ cái hoặc chữ số');

  const item = await prisma.$transaction(async (tx) => {
    const target = await tx.class.findUnique({ where: { classCode } });
    if (!target) throw fail(404, 'Không tìm thấy lớp');

    const studentCode = req.user.email.split('@')[0];
    const member = await tx.classMember.findUnique({
      where: { classId_studentCode: { classId: target.id, studentCode } },
    });
    if (!member) throw fail(403, 'MSSV chưa có trong danh sách lớp');
    if (member.studentId === req.user.id) return target;
    const { count } = await tx.classMember.updateMany({
      where: { id: member.id, studentId: null },
      data: { studentId: req.user.id, joinedAt: new Date() },
    });
    if (!count) {
      const linked = await tx.classMember.findUnique({ where: { id: member.id } });
      if (linked?.studentId !== req.user.id) throw fail(409, 'MSSV đã được liên kết với tài khoản khác');
    }
    return target;
  });

  res.json({ success: true, data: item });
}
