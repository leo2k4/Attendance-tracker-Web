import Checkin from '../pages/Checkin.jsx';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ClassCard from '../components/ClassCard.jsx';
import { api, errorMessage } from '../services/api.js';
import Button from '../components/Button.jsx';
import ChatBox from '../components/ChatBox.jsx';
import DashboardToolbar, { matchesClass } from '../components/DashboardToolbar.jsx';
import UpcomingAssignments from '../components/UpcomingAssignments.jsx';
import Modal from '../components/Modal.jsx';

export default function StudentDashboard() {
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [params, setParams] = useSearchParams();
  const [showJoin, setShowJoin] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  async function join(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get('code').trim().toUpperCase();
    setJoining(true);
    setJoinError('');
    try {
      const { data } = await api.post('/classes/join', { class_code: code });
      updateClasses(data.data);
      setNotice('Đã tham gia lớp ' + data.data.name);
      closeJoin();
    } catch (error) { setJoinError(errorMessage(error)); }
    finally { setJoining(false); }
  }

  function closeJoin() {
    setShowJoin(false);
    if (params.has('join')) setParams({}, { replace: true });
  }

  function updateClasses(item) {
    setItems((current) => [{ ...current?.find((entry) => entry.id === item.id), ...item },
      ...(current ?? []).filter((entry) => entry.id !== item.id)]);
    setRevision((value) => value + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    api.get('/classes', { signal: controller.signal }).then(({ data }) => setItems(data.data))
      .catch((error) => { if (!controller.signal.aborted) setLoadError(errorMessage(error)); });
    return () => controller.abort();
  }, [revision]);
  const visible = items?.filter((item) => matchesClass(item, query));

  return (
    <>
      <ChatBox classes={items} />
      <DashboardToolbar query={query} onSearch={setQuery} action="Tham gia lớp" onAction={() => { setJoinError(''); setShowJoin(true); }} />
      <UpcomingAssignments classes={items} />
      <h1 className="mb-4 text-2xl font-semibold">Lớp học đã tham gia</h1>
      <Checkin compact onJoined={updateClasses} />
      {notice && <p className="my-3" role="status">{notice}</p>}
      {(showJoin || params.has('join')) && <Modal title="Tham gia lớp" onClose={() => { if (!joining) closeJoin(); }}>
      <form onSubmit={join} className="grid gap-3">
        <label>Nhập mã lớp<input className="field uppercase" name="code" defaultValue={params.get('join') ?? ''}
          pattern="[A-Za-z0-9]{6}" maxLength={6} required /></label>
        <Button type="submit" disabled={joining}>Tham gia</Button>
        {joinError && <p role="alert" className="text-red-700">{joinError}</p>}
      </form>
      </Modal>}
      {!items && <p role={loadError ? 'alert' : 'status'}>{loadError || 'Đang tải danh sách lớp…'}</p>}
      {items?.length === 0 && <p className="text-muted">Bạn chưa tham gia lớp nào.</p>}
      {!!items?.length && !visible.length && <p className="mt-4 text-muted">Không tìm thấy lớp phù hợp.</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible?.map((item) => <ClassCard key={item.id} item={item} />)}
      </div>
    </>
  );
}
