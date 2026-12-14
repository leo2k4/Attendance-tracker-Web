import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import mammoth from 'mammoth';
import WordExtractor from 'word-extractor';
import JSZip from 'jszip';
export { chatQuery } from './classChat.js';

export function supportsSummary(type, name) {
  return ['pdf', 'word'].includes(type) || (type === 'powerpoint' && extname(name).toLowerCase() === '.pptx');
}

async function contentPart(path, type, name) {
  const buffer = Buffer.isBuffer(path) ? path : await readFile(path);
  if (type === 'pdf') return { inlineData: { mimeType: 'application/pdf', data: buffer.toString('base64') } };
  let text;
  if (type === 'word') {
    text = extname(name).toLowerCase() === '.doc'
      ? (await new WordExtractor().extract(buffer)).getBody()
      : (await mammoth.extractRawText({ buffer })).value;
  } else {
    const zip = await JSZip.loadAsync(buffer);
    const slides = Object.keys(zip.files).filter((key) => /^ppt\/slides\/slide\d+\.xml$/.test(key))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    text = (await Promise.all(slides.map(async (key) => {
      const xml = await zip.file(key).async('string');
      return Array.from(xml.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g), ([, value]) =>
        value.replace(/&(?:amp|lt|gt|quot|apos);/g, (entity) =>
          ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" })[entity])).join(' ');
    }))).join('\n');
  }
  if (!text.trim()) throw Object.assign(new Error('Tài liệu chưa có văn bản để tóm tắt'), { status: 422 });
  return { text };
}

export async function summarizeMaterial(fileUrl, fileType, fileName = fileUrl) {
  if (!supportsSummary(fileType, fileName)) {
    throw Object.assign(new Error('Tóm tắt hỗ trợ PDF, Word và PPTX'), { status: 415 });
  }
  const part = await contentPart(fileUrl, fileType, fileName);
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return {
    summary: 'Đây là bản tóm tắt mẫu dùng để thử giao diện khi chưa cấu hình Gemini.',
    key_points: ['Mục tiêu tài liệu', 'Nội dung trọng tâm', 'Khái niệm chính', 'Ví dụ minh họa', 'Nội dung cần ôn tập'],
    mock: true,
  };
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: 'Tóm tắt tài liệu này trong 300 từ và liệt kê 5 ý chính. Trả lời bằng tiếng Việt. Chỉ dùng nội dung tài liệu làm nguồn.' }] },
        contents: [{ parts: [part] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: {
          type: 'OBJECT', required: ['summary', 'key_points'],
          properties: { summary: { type: 'STRING' }, key_points: { type: 'ARRAY', items: { type: 'STRING' }, minItems: 5, maxItems: 5 } },
        } },
      }),
    });
    if (!response.ok) throw new Error('Gemini HTTP ' + response.status);
    const data = await response.json();
    const result = JSON.parse(data.candidates?.[0]?.content?.parts?.map((entry) => entry.text ?? '').join(''));
    if (typeof result.summary !== 'string' || !result.summary.trim() || result.key_points?.length !== 5
        || !Array.isArray(result.key_points) || result.key_points.some((point) => typeof point !== 'string' || !point.trim())) throw new Error('Invalid summary');
    return { summary: result.summary, key_points: result.key_points };
  } catch (error) {
    console.error('Gemini summary:', error.message);
    throw Object.assign(new Error('Gemini chưa trả được bản tóm tắt. Vui lòng thử lại.'), { status: 502 });
  }
}
