import '../config/env.js';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { v2 as cloudinary } from 'cloudinary';

const folders = ['materials', 'attendance', 'assignments', 'submissions'];
const filenamePattern = /^[a-f\d-]{36}(?:\.(?:pdf|jpe?g|png|docx?|pptx?|xlsx?))?$/i;
export const isOfficeFile = (name) => /\.(docx?|pptx?|xlsx?)$/i.test(name);
const missing = () => Object.assign(new Error('Tệp không còn tồn tại. Vui lòng tải lên lại nếu cần.'), { status: 404 });
const unavailable = () => Object.assign(new Error('Không thể truy cập kho lưu trữ. Vui lòng thử lại.'), { status: 502 });

function directory(folder) {
  if (!folders.includes(folder)) throw new Error('Invalid storage folder');
  return new URL('../../uploads/' + folder + '/', import.meta.url);
}

function localPath(folder, filename) {
  if (!filenamePattern.test(filename)) throw missing();
  return new URL(filename, directory(folder));
}

function cloudId(reference, folder) {
  const cloud = cloudinary.config().cloud_name;
  const prefix = 'https://res.cloudinary.com/' + cloud + '/raw/authenticated/';
  if (!cloud || !reference.startsWith(prefix)) throw missing();
  // Cloudinary secure_url có thể chứa chữ ký s--...-- trước version.
  const key = reference.slice(prefix.length)
    .replace(/^s--[^/]+--\//, '')
    .replace(/^v\d+\//, '');
  if (!key.startsWith(folder + '/') || !filenamePattern.test(key.slice(folder.length + 1))) throw missing();
  return key;
}

export async function uploadFile(buffer, folder, filename) {
  const path = localPath(folder, filename);
  const provider = process.env.STORAGE_PROVIDER || (process.env.CLOUDINARY_URL ? 'cloudinary' : 'local');
  if (provider === 'cloudinary') {
    if (!process.env.CLOUDINARY_URL) throw Object.assign(new Error('Thiếu cấu hình Cloudinary'), { status: 503 });
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({
        public_id: folder + '/' + filename, resource_type: 'raw',
        type: folder === 'attendance' ? 'authenticated' : 'upload', overwrite: false,
      }, (error, result) => {
        if (error || !result?.secure_url) reject(unavailable());
        else resolve(result.secure_url);
      });
      stream.on('error', () => reject(unavailable()));
      stream.end(buffer);
    });
  }
  if (provider !== 'local') throw Object.assign(new Error('Nhà cung cấp lưu trữ không hợp lệ'), { status: 503 });
  await mkdir(directory(folder), { recursive: true });
  await writeFile(path, buffer, { flag: 'wx' });
  return filename;
}

export async function deleteFile(reference, folder) {
  if (reference.startsWith('https://')) {
    const publicUrl = publicFileUrl(reference, folder);
    const id = publicUrl ? publicUrl.split('/raw/upload/')[1].replace(/^v\d+\//, '') : cloudId(reference, folder);
    const result = await cloudinary.uploader.destroy(id, {
      resource_type: 'raw', type: publicUrl ? 'upload' : 'authenticated', invalidate: true,
    }).catch(() => { throw unavailable(); });
    if (!['ok', 'not found'].includes(result.result)) throw unavailable();
    return;
  }
  await unlink(localPath(folder, reference)).catch((error) => { if (error.code !== 'ENOENT') throw error; });
}

export async function readStoredFile(reference, folder) {
  const publicUrl = publicFileUrl(reference, folder);
  if (publicUrl) return fetchStoredFile(publicUrl);
  if (reference.startsWith('https://')) {
    const id = cloudId(reference, folder);
    const url = cloudinary.utils.private_download_url(id, '', {
      resource_type: 'raw', type: 'authenticated', expires_at: Math.floor(Date.now() / 1000) + 60,
    });
    return fetchStoredFile(url);
  }
  return readFile(localPath(folder, reference)).catch((error) => {
    if (error.code === 'ENOENT') throw missing();
    throw error;
  });
}

async function fetchStoredFile(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) }).catch(() => { throw unavailable(); });
  if (response.status === 404) throw missing();
  if (!response.ok) throw unavailable();
  return Buffer.from(await response.arrayBuffer());
}

export function publicFileUrl(reference, folder) {
  const cloud = cloudinary.config().cloud_name;
  const prefix = 'https://res.cloudinary.com/' + cloud + '/raw/upload/';
  if (typeof reference !== 'string' || !cloud || !folders.includes(folder) || !reference.startsWith(prefix)) return null;
  const key = reference.slice(prefix.length).replace(/^v\d+\//, '');
  return key.startsWith(folder + '/') && filenamePattern.test(key.slice(folder.length + 1)) ? reference : null;
}

export const getFileUrl = (materialId) => '/materials/' + materialId + '/file';
