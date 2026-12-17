import { useEffect, useState } from 'react';
import { api, errorMessage } from '../services/api.js';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

const icons = { pdf: '📕', word: '📘', powerpoint: '📙', excel: '📗', other: '📄' };

export default function MaterialList({ classId, teacher }) {
  const [items, setItems] = useState(null);
  const [sort, setSort] = useState('time_desc');
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null);
  const path = '/classes/' + classId + '/materials';

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { params: { sort }, signal: controller.signal }).then(({ data }) => setItems(data.data))
      .catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => controller.abort();
  }, [path, sort, revision]);

  async function upload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      await api.post(path, new FormData(form));
      form.reset();
      setRevision((value) => value + 1);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  async function remove(item) {
    if (!window.confirm('Xóa tài liệu ' + item.title + '?')) return;
    setError('');
    try {
      await api.delete('/materials/' + item.id);
      setRevision((value) => value + 1);
    } catch (err) { setError(errorMessage(err)); }
  }

  async function download(item) {
    setError('');
    try {
      const { data } = await api.get('/materials/' + item.id + '/file', { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = item.file_name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setError(errorMessage(err)); }
  }

  async function preview(item) {
    if (item.file_type !== 'pdf') {
      setDialog({ item, unsupported: true });
      return;
    }
    try {
      const { data } = await api.get('/materials/' + item.id + '/file?inline=true', { responseType: 'blob' });
      setDialog({ item, previewUrl: URL.createObjectURL(data) });
    } catch (err) { setError(errorMessage(err)); }
  }

  async function summarize(item) {
    setDialog({ item });
    try {
      const { data } = await api.post('/materials/' + item.id + '/summarize');
      setDialog({ item, result: data.data });
    } catch (err) { setDialog({ item, error: errorMessage(err) }); }
  }

  return <section className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-4">
      {teacher && <form onSubmit={upload} className="flex flex-wrap items-end gap-2">
        <label>Tệp tài liệu (tối đa 10 MB)<input type="file" className="field" name="file" required disabled={busy} /></label>
        <Button disabled={busy} type="submit">{busy ? 'Đang tải lên…' : 'Tải lên'}</Button>
      </form>}
      <label>Sắp xếp<select className="field" value={sort} onChange={(event) => { setError(''); setSort(event.target.value); }}>
        <option value="time_desc">Mới nhất</option><option value="time_asc">Cũ nhất</option><option value="name_asc">Tên A–Z</option>
      </select></label>
    </div>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!items && !error && <p role="status">Đang tải tài liệu…</p>}
    {items?.length === 0 && <p>Chưa có tài liệu.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items?.map((item) => <article key={item.id} className="min-w-0 space-y-3 rounded-card border bg-white p-4">
        <h3 className="break-words font-semibold"><span aria-hidden="true">{icons[item.file_type]} </span><button type="button" className="text-left text-primary underline" onClick={() => setDialog({ item, overview: true })}>{item.title}</button></h3>
        <time className="block text-sm text-muted" dateTime={item.uploaded_at}>{new Date(item.uploaded_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</time>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="text-primary underline" onClick={() => download(item)}>Tải xuống</button>
          <button type="button" className="text-primary underline" onClick={() => preview(item)}>Xem trước</button>
          <Button disabled={!item.can_summarize} onClick={() => summarize(item)}>Tóm tắt AI</Button>
          {teacher && <button type="button" className="text-red-700" onClick={() => remove(item)}>Xóa</button>}
        </div>
      </article>)}
    </div>
    {dialog && <Modal title={dialog.previewUrl || dialog.unsupported ? 'Xem trước tài liệu' : dialog.overview ? 'Tài liệu' : 'Tóm tắt AI'} onClose={() => { if (dialog.previewUrl) URL.revokeObjectURL(dialog.previewUrl); setDialog(null); }}>
      <div className="max-h-[65vh] space-y-3 overflow-y-auto">
        <h3 className="break-words font-semibold">{dialog.item.title}</h3>
        {dialog.unsupported && <p>Định dạng này không hỗ trợ xem trước, vui lòng tải về.</p>}
        {dialog.previewUrl && <iframe title="Xem trước PDF" src={dialog.previewUrl} className="h-[60vh] w-full" />}
        {dialog.overview && <div className="flex flex-wrap gap-2">
          <Button onClick={() => download(dialog.item)}>Tải xuống</Button>
          {dialog.item.can_summarize && <Button onClick={() => summarize(dialog.item)}>Tóm tắt AI</Button>}
        </div>}
        {dialog.error && <p role="alert" className="text-red-700">{dialog.error}</p>}
        {!dialog.overview && !dialog.error && !dialog.result && <div role="status" aria-label="Đang tóm tắt" className="animate-pulse space-y-3">
          <div className="h-4 rounded bg-slate-200" /><div className="h-4 rounded bg-slate-200" /><div className="h-4 w-3/4 rounded bg-slate-200" />
        </div>}
        {dialog.result && <>
          {dialog.result.mock && <p className="text-muted">Bản mẫu</p>}
          <h4 className="font-semibold text-primary">Tổng quan</h4>
          <p className="whitespace-pre-wrap leading-relaxed">{dialog.result.summary}</p>
          <h4 className="font-semibold text-primary">Ý chính</h4>
          <ul className="list-disc space-y-1 pl-6">{dialog.result.key_points.map((point, index) => <li key={index}>{point}</li>)}</ul>
          <h4 className="font-semibold text-primary">Thuật ngữ quan trọng</h4>
          <ul className="flex flex-wrap gap-2">{dialog.result.keywords?.map((word, index) =>
            <li key={index} className="rounded bg-blue-50 px-2 py-1 text-sm">{word}</li>)}</ul>
        </>}
      </div>
    </Modal>}
  </section>;
}
