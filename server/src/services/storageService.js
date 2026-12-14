import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const directory = new URL('../../uploads/materials/', import.meta.url);

function localPath(key) {
  if ((process.env.STORAGE_PROVIDER || 'local') !== 'local') {
    throw Object.assign(new Error('Nhà cung cấp lưu trữ chưa được tích hợp'), { status: 503 });
  }
  if (!/^[a-f0-9-]{36}$/i.test(key)) throw new Error('Invalid storage key');
  return fileURLToPath(new URL(key, directory));
}

export async function uploadFile(key, buffer) {
  const path = localPath(key);
  await mkdir(directory, { recursive: true });
  await writeFile(path, buffer, { flag: 'wx' });
}

export async function deleteFile(key) {
  await unlink(localPath(key)).catch((error) => { if (error.code !== 'ENOENT') throw error; });
}

export function readStoredFile(key) {
  return readFile(localPath(key)).catch((error) => {
    if (error.code === 'ENOENT') error.status = 404;
    throw error;
  });
}

export const getFileUrl = (materialId) => '/materials/' + materialId + '/file';
