import { useState } from 'react';
import { api, errorMessage } from '../services/api.js';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

const fields = [
  { key: 'student_code', label: 'MSSV', required: true },
  { key: 'full_name', label: 'Họ tên', required: true },
  { key: 'email', label: 'Email', required: false },
  { key: 'dob', label: 'Ngày sinh', required: false },
];

export default function ImportStudentsModal({ classId, onClose, onImported }) {
  const [preview, setPreview] = useState(null);
  const [mapping, setMapping] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const path = `/classes/${classId}/import`;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (!preview) {
        const form = new FormData(event.currentTarget);
        const { data } = await api.post(`${path}/preview`, form);
        setPreview(data.data);
        setMapping(data.data.mapping);
      } else {
        const { data } = await api.post(`${path}/confirm`, { mapping, rows: preview.rows });
        setResult(data.data);
        onImported();
      }
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  function changeColumn(field, value) {
    const next = { ...mapping };
    if (value === '') delete next[field];
    else next[field] = Number(value);
    setMapping(next);
  }

  return (
    <Modal title="Nhập danh sách sinh viên" onClose={() => { if (!busy) onClose(); }}>
      {result ? (
        <div className="grid gap-4" role="status">
          <p>Đã nhập {result.imported} · Không hợp lệ {result.failed} · Trùng MSSV {result.skipped}</p>
          <Button onClick={onClose}>Xong</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          {preview ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {fields.map(({ key, label, required }) => (
                  <label key={key}>{label}
                    <select className="field" required={required} value={mapping[key] ?? ''} onChange={(event) => changeColumn(key, event.target.value)}>
                      <option value="">{required ? 'Chọn cột' : key === 'email' ? 'Tạo email ICTU từ MSSV' : 'Bỏ qua'}</option>
                      {preview.headers.map((header, index) => <option key={index} value={index}>{index + 1}. {header || 'Cột trống'}</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <div className="overflow-x-auto rounded-card border">
                <table className="mobile-cards w-full text-left text-sm">
                  <caption className="p-2 text-left font-medium">Dòng mẫu</caption>
                  <thead className="bg-background">
                    <tr>{fields.map(({ key, label }) => <th className="whitespace-nowrap p-2" scope="col" key={key}>{label}</th>)}</tr>
                  </thead>
                  <tbody>{preview.sample_rows.map((row, rowIndex) => (
                    <tr className="border-t" key={rowIndex}>
                      {fields.map(({ key, label }) => <td data-label={label} className="p-2" key={key}>{row[mapping[key]] || (key === 'email' && row[mapping.student_code]?.trim() ? `${row[mapping.student_code].trim().toLowerCase()}@ictu.edu.vn` : '—')}</td>)}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </>
          ) : (
            <label>Tệp CSV hoặc Excel
              <input className="field" type="file" name="file" accept=".csv,.xlsx,.xls" required />
            </label>
          )}
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-3">
            {preview && <Button disabled={busy} onClick={() => { setPreview(null); setError(''); }}>Đổi tệp</Button>}
            <Button type="submit" disabled={busy}>{busy ? 'Đang xử lý…' : preview ? `Xác nhận nhập ${preview.rows.length} dòng` : 'Xem trước'}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
