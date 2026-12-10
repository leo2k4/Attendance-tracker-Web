import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '../config/db.js';
import { summarizeMaterial, supportsSummary } from '../services/aiService.js';

const directory = fileURLToPath(new URL('../../uploads/materials/', import.meta.url));
const fail = (status, message) => Object.assign(new Error(message), { status });
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const types = { '.doc': 'word', '.docx': 'word', '.ppt': 'powerpoint', '.pptx': 'powerpoint',
  '.xls': 'excel', '.xlsx': 'excel', '.pdf': 'pdf' };
const sorts = { time_desc: { uploadedAt: 'desc' }, time_asc: { uploadedAt: 'asc' }, name_asc: { title: 'asc' } };
const pending = new Map();

function access(req) {
  if (!uuid.test(req.params.id)) throw fail(400, 'ID không hợp lệ');
  return req.user.role === 'teacher' ? { teacherId: req.user.id } : { members: { some: { studentId: req.user.id } } };
}

function metadata(row) {
  return { id: row.id, title: row.title, file_name: row.fileName, file_type: row.fileType,
    uploaded_at: row.uploadedAt, file_size_bytes: Number(row.fileSizeBytes),
    can_summarize: supportsSummary(row.fileType, row.fileName) };
}

async function findMaterial(req) {
  const row = await prisma.material.findFirst({ where: { id: req.params.id, class: access(req) } });
  if (!row || !uuid.test(row.fileUrl)) throw fail(404, 'Không tìm thấy tài liệu');
  return row;
}

export async function listMaterials(req, res) {
  const sort = req.query.sort ?? 'time_desc';
  if (typeof sort !== 'string' || !Object.hasOwn(sorts, sort)) throw fail(400, 'Cách sắp xếp không hợp lệ');
  const item = await prisma.class.findFirst({
    where: { id: req.params.id, ...access(req) },
    select: { materials: { orderBy: [sorts[sort], { id: 'asc' }] } },
  });
  if (!item) throw fail(404, 'Không tìm thấy lớp');
  res.json({ success: true, data: item.materials.map(metadata) });
}

export async function uploadMaterial(req, res) {
  if (!req.file?.size) throw fail(400, 'Chọn tệp tài liệu');
  const fileName = basename(req.file.originalname).slice(0, 255);
  const fileType = types[extname(fileName).toLowerCase()] ?? 'other';
  const fileUrl = randomUUID();
  const path = join(directory, fileUrl);
  await mkdir(directory, { recursive: true });
  await writeFile(path, req.file.buffer, { flag: 'wx' });
  let row;
  try {
    row = await prisma.material.create({ data: { classId: req.rosterClassId, uploadedBy: req.user.id,
      title: fileName, fileName, fileType, fileUrl, fileSizeBytes: BigInt(req.file.size) } });
  } catch (error) {
    await unlink(path).catch(console.error);
    throw error;
  }
  res.status(201).json({ success: true, data: metadata(row) });
}

export async function deleteMaterial(req, res) {
  const row = await findMaterial(req);
  await prisma.material.delete({ where: { id: row.id, class: access(req) } });
  await unlink(join(directory, row.fileUrl)).catch((error) => { if (error.code !== 'ENOENT') console.error(error); });
  res.json({ success: true });
}

export async function downloadMaterial(req, res) {
  const row = await findMaterial(req);
  res.set('Cache-Control', 'private, no-store').download(join(directory, row.fileUrl), row.fileName);
}

export async function summarize(req, res) {
  const row = await findMaterial(req);
  if (row.summary && Array.isArray(row.keyPoints)) {
    return res.json({ success: true, data: { summary: row.summary, key_points: row.keyPoints } });
  }
  if (!pending.has(row.id)) {
    const task = summarizeMaterial(join(directory, row.fileUrl), row.fileType, row.fileName)
      .then(async (result) => {
        if (!result.mock) await prisma.material.update({ where: { id: row.id },
          data: { summary: result.summary, keyPoints: result.key_points } });
        return result;
      }).finally(() => pending.delete(row.id));
    pending.set(row.id, task);
  }
  res.json({ success: true, data: await pending.get(row.id) });
}
