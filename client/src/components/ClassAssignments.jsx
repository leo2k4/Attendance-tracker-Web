import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from './Button.jsx';
import Modal from './Modal.jsx';
import { api, errorMessage } from '../services/api.js';

export const statusLabels = { pending: 'Chưa nộp', submitted: 'Đã nộp', late: 'Nộp muộn' };
const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
});

export function formatDeadline(value) {
  if (value == null || (typeof value === 'string' && !value.trim())) return '—';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateFormatter.format(date) : '—';
}

export default function ClassAssignments({ classId, teacher }) {
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const path = '/classes/' + classId + '/assignments';

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { signal: controller.signal }).then(({ data }) => setItems(data.data))
      .catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => controller.abort();
  }, [path]);

  async function save(event) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setFormError('');
    try {
      if (editing.remove) {
        await api.delete('/assignments/' + editing.id);
        setItems((current) => current.filter((item) => item.id !== editing.id));
      } else {
        payload.deadline = new Date(payload.deadline + '+07:00').toISOString();
        payload.max_score = Number(payload.max_score);
        const multipart = new FormData();
        for (const key of ['title', 'description', 'deadline', 'max_score']) multipart.append(key, payload[key]);
        if (payload.attachment?.name) multipart.append('attachment', payload.attachment);
        const { data } = editing.id ? await api.put('/assignments/' + editing.id, payload) : await api.post(path, multipart);
        setItems((current) => [...current.filter((item) => item.id !== data.data.id), data.data]
          .sort((a, b) => a.deadline.localeCompare(b.deadline)));
      }
      setEditing(null);
    } catch (err) { setFormError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  function open(item) {
    setFormError('');
    setEditing(item);
  }

  return <div className="space-y-4">
    {teacher && <Button disabled={!items} onClick={() => open({})}>Giao bài tập</Button>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!items && !error && <p role="status">Đang tải bài tập…</p>}
    {items?.length === 0 && <p>Chưa có bài tập.</p>}
    {items?.map((item) => <article key={item.id} className="space-y-2 rounded-card border bg-white p-4">
      <Link className="font-semibold text-primary" to={'/assignments/' + item.id}>{item.title}</Link>
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="rounded bg-slate-100 px-2 py-1">Hạn {formatDeadline(item.deadline)}</span>
        {!teacher && <span className={`rounded px-2 py-1 ${item.submission_status === 'late' ? 'bg-orange-100' : item.submission_status === 'submitted' ? 'bg-green-100' : 'bg-slate-100'}`}>{statusLabels[item.submission_status]}</span>}
      </div>
      {teacher && <div className="flex gap-3">
        <button className="text-primary" onClick={() => open(item)}>Chỉnh sửa</button>
        <button className="text-red-700" onClick={() => open({ ...item, remove: true })}>Xóa</button>
      </div>}
    </article>)}
    {editing && <Modal title={editing.remove ? 'Xóa bài tập' : editing.id ? 'Chỉnh sửa bài tập' : 'Giao bài tập'}
      onClose={() => { if (!busy) setEditing(null); }}>
      <form className="grid gap-3" onSubmit={save}>
        {editing.remove ? <p>Xóa bài tập {editing.title} và các bài đã nộp?</p> : <>
          <label>Tiêu đề<input className="field" name="title" required maxLength={200} defaultValue={editing.title} /></label>
          <label>Mô tả<textarea className="field" name="description" defaultValue={editing.description} /></label>
          <label>Hạn nộp (giờ Việt Nam)<input className="field" name="deadline" type="datetime-local" required
            defaultValue={editing.deadline && new Date(Date.parse(editing.deadline) + 7 * 3600000).toISOString().slice(0, 16)} /></label>
          <label>Điểm tối đa<input className="field" name="max_score" type="number" min="0.01" step="0.01" required defaultValue={editing.maxScore ?? 10} /></label>
          {!editing.id && <label>Tệp đính kèm (tùy chọn, tối đa 10 MB)<input className="field" type="file" name="attachment" /></label>}
        </>}
        {formError && <p role="alert" className="text-red-700">{formError}</p>}
        <Button type="submit" disabled={busy}>{editing.remove ? 'Xác nhận xóa' : 'Lưu bài tập'}</Button>
      </form>
    </Modal>}
  </div>;
}
