import { useEffect, useState } from 'react';
import Button from '../components/Button.jsx';
import ClassCard from '../components/ClassCard.jsx';
import Modal from '../components/Modal.jsx';
import Toast from '../components/Toast.jsx';
import { api, errorMessage } from '../services/api.js';

export default function TeacherDashboard() {
  const [items, setItems] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get('/classes', { signal: controller.signal }).then(({ data }) => setItems(data.data))
      .catch((error) => { if (!controller.signal.aborted) setLoadError(errorMessage(error)); });
    return () => controller.abort();
  }, []);

  function open(mode, item) {
    setFormError('');
    setDialog({ mode, item });
  }

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { mode, item } = dialog;
    setBusy(true);
    setFormError('');
    try {
      if (mode === 'delete') {
        await api.delete(`/classes/${item.id}`);
        setItems((current) => current.filter((entry) => entry.id !== item.id));
      } else {
        const payload = { name: form.get('name'), subject: form.get('subject'), faculty: form.get('faculty'), total_sessions: Number(form.get('count')) };
        const { data } = mode === 'edit' ? await api.put(`/classes/${item.id}`, payload) : await api.post('/classes', payload);
        setItems((current) => mode === 'edit' ? current.map((entry) => entry.id === item.id ? data.data : entry) : [data.data, ...current]);
      }
      setNotice({ message: { delete: 'Đã xóa lớp', edit: 'Đã cập nhật lớp', create: 'Đã tạo lớp' }[mode] });
      setDialog(null);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ChatBox classes={items} teacher />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Lớp tôi dạy</h1>
        <Button disabled={!items} onClick={() => open('create')}>Tạo lớp</Button>
      </div>
      {!items && <p role={loadError ? 'alert' : 'status'}>{loadError || 'Đang tải danh sách lớp…'}</p>}
      {items?.length === 0 && <p className="text-muted">Bạn chưa tạo lớp nào.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items?.map((item) => <ClassCard key={item.id} item={item} onEdit={() => open('edit', item)} onDelete={() => open('delete', item)} />)}
      </div>
      {dialog && (
        <Modal title={{ create: 'Tạo lớp', edit: 'Chỉnh sửa lớp', delete: 'Xóa lớp' }[dialog.mode]} onClose={() => { if (!busy) setDialog(null); }}>
          <form onSubmit={submit} className="grid gap-4">
            {dialog.mode === 'delete' ? <p>Xóa lớp {dialog.item.name} và dữ liệu thuộc lớp?</p> : (
              <>
                <label>Tên lớp<input className="field" name="name" required maxLength={200} defaultValue={dialog.item?.name} /></label>
                <label>Môn học<input className="field" name="subject" required maxLength={200} defaultValue={dialog.item?.subject} /></label>
                <label>Khoa<select className="field" name="faculty" defaultValue={dialog.item?.faculty ?? ''}>
                  <option value="">Chưa chọn khoa</option>
                  {[...new Set(['CNTT', 'Điện tử', 'Kinh tế', 'Khác', dialog.item?.faculty].filter(Boolean))]
                    .map((faculty) => <option key={faculty}>{faculty}</option>)}
                </select></label>
                <label>Số buổi<input className="field" name="count" type="number" required min={1} max={2147483647} defaultValue={dialog.item?.totalSessions ?? 9} /></label>
              </>
            )}
            {formError && <p role="alert" className="text-red-700">{formError}</p>}
            <Button type="submit" disabled={busy}>{dialog.mode === 'delete' ? 'Xác nhận xóa' : 'Lưu lớp'}</Button>
          </form>
        </Modal>
      )}
      <Toast notice={notice} onClose={() => setNotice(null)} />
    </>
  );
}
import ChatBox from '../components/ChatBox.jsx';
