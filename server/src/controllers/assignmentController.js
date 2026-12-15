import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '../config/db.js';

const directory = fileURLToPath(new URL('../../uploads/submissions/', import.meta.url));
const attachments = fileURLToPath(new URL('../../uploads/assignments/', import.meta.url));
const fail = (status, message) => Object.assign(new Error(message), { status });
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const gradeFields = { score: true, feedback: true, gradedAt: true };
const submissionFields = { id: true, fileName: true, submittedAt: true, isLate: true, studentId: true };

function access(req) {
  if (!uuid.test(req.params.id)) throw fail(400, 'ID không hợp lệ');
  return req.user.role === 'teacher' ? { teacherId: req.user.id }
    : { members: { some: { studentId: req.user.id } } };
}

async function findAssignment(req) {
  const item = await prisma.assignment.findFirst({ where: { id: req.params.id, class: access(req) } });
  if (!item) throw fail(404, 'Không tìm thấy bài tập');
  return item;
}

function fields(body) {
  const { title, description = '', deadline, max_score = 10 } = body ?? {};
  const maxScore = typeof max_score === 'string' && max_score.trim() ? Number(max_score) : max_score;
  const due = typeof deadline === 'string' ? new Date(deadline) : new Date(NaN);
  if (typeof title !== 'string' || !title.trim() || title.length > 200 || typeof description !== 'string'
      || !Number.isFinite(due.getTime()) || !Number.isFinite(maxScore) || maxScore <= 0) {
    throw fail(400, 'Thông tin bài tập không hợp lệ');
  }
  return { title: title.trim(), description, deadline: due, maxScore };
}

export async function createAssignment(req, res) {
  const values = fields(req.body);
  let path;
  if (req.file) {
    values.attachmentUrl = randomUUID();
    values.attachmentName = basename(req.file.originalname).slice(0, 255);
    path = join(attachments, values.attachmentUrl);
    await mkdir(attachments, { recursive: true });
    await writeFile(path, req.file.buffer, { flag: 'wx' });
  }
  let data;
  try {
    data = await prisma.assignment.create({ data: {
      ...values, class: { connect: { id: req.params.id, teacherId: req.user.id } },
    } });
  } catch (error) {
    if (path) await unlink(path).catch(console.error);
    throw error;
  }
  res.status(201).json({ success: true, data });
}

export async function listAssignments(req, res) {
  const where = { id: req.params.id, ...access(req) };
  const student = req.user.role === 'student';
  const item = await prisma.class.findFirst({ where, select: { assignments: {
    orderBy: { deadline: 'asc' },
    include: student ? { submissions: { where: { studentId: req.user.id }, select: { isLate: true } } } : undefined,
  } } });
  if (!item) throw fail(404, 'Không tìm thấy lớp');
  const data = item.assignments.map(({ submissions, ...assignment }) => ({
    ...assignment, ...(student && { submission_status: submissions.length
      ? (submissions[0].isLate ? 'late' : 'submitted') : 'pending' }),
  }));
  res.json({ success: true, data });
}

export async function getAssignment(req, res) {
  const { attachmentUrl, attachmentName, ...item } = await findAssignment(req);
  res.json({ success: true, data: { ...item, attachment_name: attachmentName,
    attachment_url: attachmentUrl ? '/assignments/' + item.id + '/attachment' : null } });
}

export async function downloadAttachment(req, res) {
  const item = await findAssignment(req);
  if (!item.attachmentUrl || !uuid.test(item.attachmentUrl)) throw fail(404, 'Không tìm thấy tệp đính kèm');
  res.set('Cache-Control', 'private, no-store').download(join(attachments, item.attachmentUrl), item.attachmentName);
}

export async function updateAssignment(req, res) {
  const data = await prisma.assignment.update({
    where: { id: req.params.id, class: access(req) }, data: fields(req.body),
  });
  res.json({ success: true, data });
}

export async function deleteAssignment(req, res) {
  const item = await prisma.assignment.delete({ where: { id: req.params.id, class: access(req) },
    include: { submissions: { select: { fileUrl: true } } } });
  await Promise.all(item.submissions.filter(({ fileUrl }) => uuid.test(fileUrl))
    .map(({ fileUrl }) => unlink(join(directory, fileUrl)).catch(console.error)));
  if (item.attachmentUrl && uuid.test(item.attachmentUrl)) {
    await unlink(join(attachments, item.attachmentUrl)).catch(console.error);
  }
  res.json({ success: true });
}

export async function submit(req, res) {
  const assignment = await findAssignment(req);
  if (!req.file?.size) throw fail(400, 'Chọn tệp bài nộp');
  const fileUrl = randomUUID();
  const fileName = basename(req.file.originalname).slice(0, 255);
  const path = join(directory, fileUrl);
  await mkdir(directory, { recursive: true });
  await writeFile(path, req.file.buffer, { flag: 'wx' });
  let data;
  try {
    const submittedAt = new Date();
    data = await prisma.submission.create({
      data: { assignmentId: assignment.id, studentId: req.user.id, fileUrl, fileName, submittedAt,
        isLate: submittedAt > assignment.deadline },
      select: submissionFields,
    });
  } catch (error) {
    await unlink(path).catch(console.error);
    if (error.code === 'P2002') throw fail(409, 'Bạn đã nộp bài tập này');
    throw error;
  }
  res.status(201).json({ success: true, data });
}

export async function mySubmission(req, res) {
  const item = await findAssignment(req);
  const data = await prisma.submission.findUnique({
    where: { assignmentId_studentId: { assignmentId: item.id, studentId: req.user.id } },
    select: submissionFields,
  });
  res.json({ success: true, data });
}

export async function listSubmissions(req, res) {
  const item = await findAssignment(req);
  const data = await prisma.submission.findMany({ where: { assignmentId: item.id },
    select: { ...submissionFields, ...gradeFields, student: { select: { fullName: true, email: true } } },
    orderBy: { submittedAt: 'asc' } });
  res.json({ success: true, data });
}

export async function downloadSubmission(req, res) {
  const item = await findAssignment(req);
  if (!uuid.test(req.params.submissionId)) throw fail(404, 'Không tìm thấy bài nộp');
  const row = await prisma.submission.findFirst({ where: {
    id: req.params.submissionId, assignmentId: item.id,
    ...(req.user.role === 'student' && { studentId: req.user.id }),
  } });
  if (!row || !uuid.test(row.fileUrl)) throw fail(404, 'Không tìm thấy tệp');
  res.set('Cache-Control', 'private, no-store').download(join(directory, row.fileUrl), row.fileName);
}

export async function gradeSubmission(req, res) {
  if (!uuid.test(req.params.id)) throw fail(400, 'ID không hợp lệ');
  const { score, feedback = '' } = req.body ?? {};
  if (!Number.isFinite(score) || score < 0 || typeof feedback !== 'string') {
    throw fail(400, 'Điểm hoặc phản hồi không hợp lệ');
  }
  const where = { id: req.params.id, assignment: { class: { teacherId: req.user.id } } };
  const row = await prisma.submission.findFirst({
    where, select: { assignment: { select: { maxScore: true } } },
  });
  if (!row) throw fail(404, 'Không tìm thấy bài nộp');
  if (row.assignment.maxScore.lt(score)) throw fail(400, 'Điểm vượt quá điểm tối đa');
  const data = await prisma.submission.update({
    where: { ...where, assignment: { ...where.assignment, maxScore: { gte: score } } },
    data: { score, feedback: feedback.trim(), gradedAt: new Date() },
    select: { id: true, ...gradeFields },
  });
  res.json({ success: true, data });
}

export async function getMyGrades(req, res) {
  const item = await prisma.class.findFirst({
    where: { id: req.params.id, ...access(req) },
    select: { name: true, assignments: {
      orderBy: { deadline: 'asc' },
      select: { id: true, title: true, maxScore: true, submissions: {
        where: { studentId: req.user.id }, select: gradeFields,
      } },
    } },
  });
  if (!item) throw fail(404, 'Không tìm thấy lớp');
  const assignments = item.assignments.map(({ submissions: [submission], ...assignment }) => ({
    ...assignment,
    score: submission?.score ?? null,
    feedback: submission?.feedback ?? null,
    gradedAt: submission?.gradedAt ?? null,
    status: submission?.gradedAt ? 'graded' : submission ? 'pending' : 'not_submitted',
  }));
  res.json({ success: true, data: { name: item.name, assignments } });
}
