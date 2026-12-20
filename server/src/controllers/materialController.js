import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { basename, extname } from 'node:path';
import { prisma } from '../config/db.js';
import { logNotificationError, notifyClassStudents } from '../services/notificationService.js';
import { summarizeMaterial, supportsSummary } from '../services/aiService.js';

import { uploadFile, deleteFile, readStoredFile, getFileUrl, publicFileUrl, isOfficeFile } from '../services/storageService.js';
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
    file_url: getFileUrl(row.id), publicPreviewUrl: publicFileUrl(row.fileUrl, 'materials'),
    privatePreview: row.fileUrl?.includes('/raw/authenticated/') ?? false,
    can_summarize: supportsSummary(row.fileType, row.fileName) };
}

async function findMaterial(req) {
  const row = await prisma.material.findFirst({ where: { id: req.params.id, class: access(req) } });
  if (!row || !row.fileUrl) throw fail(404, 'Không tìm thấy tài liệu');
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
  const extension = extname(fileName).toLowerCase();
  const fileUrl = await uploadFile(req.file.buffer, 'materials',
    randomUUID() + (isOfficeFile(fileName) || /^\.(pdf|png|jpe?g)$/.test(extension) ? extension : ''));

  let row;
  try {
    row = await prisma.material.create({ data: { classId: req.rosterClassId, uploadedBy: req.user.id,
      title: fileName, fileName, fileType, fileUrl, fileSizeBytes: BigInt(req.file.size) } });
  } catch (error) {
    await deleteFile(fileUrl, 'materials').catch(console.error);
    throw error;
  }
  await notifyClassStudents('Tài liệu mới', row.title, 'class',
    { class_id: row.classId, material_id: row.id }).catch(logNotificationError);
  res.status(201).json({ success: true, data: metadata(row) });
}

export async function deleteMaterial(req, res) {
  const row = await findMaterial(req);
  await prisma.material.delete({ where: { id: row.id, class: access(req) } });
  await deleteFile(row.fileUrl, 'materials').catch((error) => { if (error.code !== 'ENOENT') console.error(error); });
  res.json({ success: true });
}

export async function downloadMaterial(req, res) {
  const row = await findMaterial(req);
  const publicPreviewUrl = publicFileUrl(row.fileUrl, 'materials');
  if (req.query.inline === 'true' && publicPreviewUrl && isOfficeFile(row.fileName)) {
    return res.set('Cache-Control', 'private, no-store').json({ success: true, data: { publicPreviewUrl } });
  }
  const buffer = await readStoredFile(row.fileUrl, 'materials');
  const inline = req.query.inline === 'true';
  res.set('Cache-Control', 'private, no-store')
    .type(extname(row.fileName).slice(1))
    .set('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(row.fileName)}`)
    .send(buffer);
}

export async function summarize(req, res) {
  console.log('summarize called', req.params.id);
  const row = await findMaterial(req);
  if (req.query.refresh !== 'true') {
    if (row.summaryJson) {
      console.log('summarize cache hit (summary_json)', row.id);
      return res.json({ success: true, data: row.summaryJson });
    }
    if (row.summary && Array.isArray(row.keyPoints)) {
      const legacy = { summary: row.summary, key_points: row.keyPoints,
        keywords: Array.isArray(row.keywords) ? row.keywords : [] };
      const { count } = await prisma.material.updateMany({
        where: { id: row.id, summaryJson: { equals: Prisma.AnyNull } },
        data: { summaryJson: legacy },
      });
      console.log('summarize cache backfill', row.id, count);
      const current = count ? legacy : (await findMaterial(req)).summaryJson;
      return res.json({ success: true, data: current ?? legacy });
    }
  }
  if (!pending.has(row.id)) {
    console.log('summarize cache miss, calling Gemini', row.id);
    const task = readStoredFile(row.fileUrl, 'materials').then((buffer) => summarizeMaterial(buffer, row.fileType, row.fileName))
      .then(async (result) => {
        if (!result.mock) await prisma.material.update({ where: { id: row.id },
          data: { summaryJson: result, summary: result.summary, keyPoints: result.key_points, keywords: result.keywords } });
        return result;
      }).finally(() => pending.delete(row.id));
    pending.set(row.id, task);
  }
  res.json({ success: true, data: await pending.get(row.id) });
}
