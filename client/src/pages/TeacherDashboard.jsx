import { useEffect, useState } from 'react';
import Button from '../components/Button.jsx';
import ClassCard from '../components/ClassCard.jsx';
import Modal from '../components/Modal.jsx';
import Toast from '../components/Toast.jsx';
import ChatBox from '../components/ChatBox.jsx';
import DashboardToolbar, { matchesClass } from '../components/DashboardToolbar.jsx';
import UpcomingAssignments from '../components/UpcomingAssignments.jsx';
import { faculties, facultyLabel } from '../constants/faculties.js';
import { api, errorMessage } from '../services/api.js';

export default function TeacherDashboard() {
  const [items, setItems] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState('');
  const [facultyChoice, setFacultyChoice] = useState('');
  const [query, setQuery] = useState('');

  const groups = new Map();
  for (const item of items ?? []) {
    if (!matchesClass(item, query)) continue;
    const faculty = item.faculty?.trim() || '';
    if (!groups.has(faculty)) groups.set(faculty, []);
    groups.get(faculty).push(item);
  }
  const facultyOptions = [...new Set([
    ...faculties, ...(items ?? []).map((item) => item.faculty?.trim() || ''),
  ])];

  useEffect(() => {
    const controller = new AbortController();
    api.get('/classes', { signal: controller.signal }).then(({ data }) => setItems(data.data))
      .catch((error) => { if (!controller.signal.aborted) setLoadError(errorMessage(error)); });
    return () => controller.abort();
  }, []);

  function open(mode, item) {
    setFormError('');
    const faculty = item?.faculty?.trim();
    setFacultyChoice(mode === 'create' ? faculties[0] : faculties.includes(faculty) ? faculty : 'Khác');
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
        const faculty = facultyChoice === 'Khác' ? form.get('customFaculty').trim() : facultyChoice;
        const payload = { name: form.get('name'), subject: form.get('subject'), faculty, total_sessions: Number(form.get('count')) };
        const { data } = mode === 'edit' ? await api.put(`/classes/${item.id}`, payload) : await api.post('/classes', payload);
        setItems((current) => mode === 'edit'
          ? current.map((entry) => entry.id === item.id ? { ...entry, ...data.data } : entry)
          : [{ _count: { members: 0 }, ...data.data }, ...current]);
        if (filter && filter !== 'faculty:' + faculty) setFilter('');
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
      <DashboardToolbar query={query} onSearch={setQuery} action="Tạo lớp" disabled={!items} onAction={() => open('create')} />
      <UpcomingAssignments classes={items} />
      <h1 className="mb-4 text-2xl font-semibold">Lớp học đang dạy</h1>
      {!items && <p role={loadError ? 'alert' : 'status'}>{loadError || 'Đang tải danh sách lớp…'}</p>}
      {items?.length === 0 && <p className="text-muted">Bạn chưa tạo lớp nào.</p>}
      {!!items?.length && query.trim() && !groups.size && <p className="mb-4 text-muted">Không tìm thấy lớp phù hợp.</p>}
      <label className="mb-6 block max-w-sm">Lọc theo khoa
        <select className="field" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">Tất cả</option>
          {facultyOptions.map((faculty) => <option key={faculty} value={'faculty:' + faculty}>{facultyLabel(faculty)}</option>)}
        </select>
      </label>
      {filter && !groups.has(filter.slice('faculty:'.length)) && <p className="text-muted">Khoa này chưa có lớp.</p>}
      <div className="space-y-8">
        {facultyOptions.filter((faculty) => groups.has(faculty) && (!filter || filter === 'faculty:' + faculty))
          .map((faculty) => <section key={faculty} className="space-y-3">
            <h2 className="break-words text-lg font-semibold">{facultyLabel(faculty)}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {groups.get(faculty).map((item) => <ClassCard key={item.id} item={item} onEdit={() => open('edit', item)} onDelete={() => open('delete', item)} />)}
            </div>
          </section>)}
      </div>
      {dialog && (
        <Modal title={{ create: 'Tạo lớp', edit: 'Chỉnh sửa lớp', delete: 'Xóa lớp' }[dialog.mode]} onClose={() => { if (!busy) setDialog(null); }}>
          <form onSubmit={submit} className="grid gap-4">
            {dialog.mode === 'delete' ? <p>Xóa lớp {dialog.item.name} và dữ liệu thuộc lớp?</p> : (
              <>
                <label>Tên lớp<input className="field" name="name" required maxLength={200} defaultValue={dialog.item?.name} /></label>
                <label>Môn học<input className="field" name="subject" required maxLength={200} defaultValue={dialog.item?.subject} /></label>
                <label>Khoa<select className="field" value={facultyChoice} onChange={(event) => setFacultyChoice(event.target.value)}>
                  {[...faculties, 'Khác'].map((faculty) => <option key={faculty}>{faculty}</option>)}
                </select></label>
                {facultyChoice === 'Khác' && <label>Tên khoa
                  <input className="field" name="customFaculty" maxLength={100}
                    defaultValue={faculties.includes(dialog.item?.faculty?.trim()) ? '' : dialog.item?.faculty ?? ''} />
                </label>}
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
