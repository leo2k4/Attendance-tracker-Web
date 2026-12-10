import Papa from 'papaparse';
import XLSX from 'xlsx';

const aliases = {
  full_name: ['ho ten', 'ho va ten', 'name', 'full name'],
  student_code: ['mssv', 'ma so', 'ma sinh vien', 'student code'],
  email: ['email'],
  dob: ['ngay sinh', 'dob'],
};

function normalize(header) {
  return header.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[_\s]+/g, ' ');
}

export function mapColumns(headers) {
  const normalized = headers.map(normalize);
  return Object.fromEntries(Object.entries(aliases)
    .map(([field, names]) => [field, normalized.findIndex((header) => names.includes(header))])
    .filter(([, index]) => index >= 0));
}

export const maxRows = 5000;
export const maxColumns = 100;
const headerSearchRows = 100;
export const studentCodePattern = /^[a-z0-9._+-]{1,100}$/i;

export function parseFile(buffer, mimetype, filename = '') {
  const extension = filename.toLowerCase().split('.').pop();
  const format = ['csv', 'xlsx', 'xls'].includes(extension) ? extension : ({
    'text/csv': 'csv',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  })[mimetype];
  if (!format) throw Object.assign(new Error('Chọn tệp CSV, XLSX hoặc XLS'), { status: 415 });

  let cells;
  try {
    if (format === 'csv') {
      const parsed = Papa.parse(buffer.toString('utf8'), { skipEmptyLines: 'greedy' });
      if (parsed.errors.some((error) => error.code !== 'UndetectableDelimiter')) throw new Error();
      cells = parsed.data;
    } else {
      const workbook = XLSX.read(buffer, { type: 'buffer', sheets: 0, sheetRows: maxRows + headerSearchRows + 2 });
      cells = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], {
        header: 1, raw: false, defval: '', blankrows: false,
      });
    }
  } catch {
    throw Object.assign(new Error('Không đọc được tệp danh sách'), { status: 400 });
  }

  const headerIndex = cells.slice(0, headerSearchRows).findIndex((row) => {
    const mapping = mapColumns(row);
    return mapping.student_code !== undefined && mapping.full_name !== undefined;
  });
  const [header = [], ...body] = cells.slice(Math.max(headerIndex, 0));
  const mapping = mapColumns(header);
  const rows = headerIndex > 0 ? body.filter((row) =>
    studentCodePattern.test(row[mapping.student_code]?.trim() ?? '') && row[mapping.full_name]?.trim()) : body;
  if (!header.length || !rows.length) {
    throw Object.assign(new Error('Tệp cần có tiêu đề và ít nhất một dòng sinh viên'), { status: 400 });
  }
  if (rows.length > maxRows || cells.some((row) => row.length > maxColumns)) {
    throw Object.assign(new Error('Danh sách tối đa 5.000 dòng và 100 cột'), { status: 413 });
  }
  return {
    headers: header.map((cell) => String(cell).trim()),
    rows: rows.map((row) => row.map(String)),
  };
}
