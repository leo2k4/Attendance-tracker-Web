import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import ImportStudentsModal from '../components/ImportStudentsModal.jsx';
import MembersTable from '../components/MembersTable.jsx';
import MemberModal from '../components/MemberModal.jsx';
import ClassSessions from '../components/ClassSessions.jsx';
import ClassStats from '../components/ClassStats.jsx';
import ClassAssignments from '../components/ClassAssignments.jsx';
import MaterialList from '../components/MaterialList.jsx';
import Checkin from './Checkin.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api, errorMessage } from '../services/api.js';

export default function ClassDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  return <ClassMembers key={id} id={id} teacher={user.role === 'teacher'} />;
}

function ClassMembers({ id, teacher }) {
  const [params, setParams] = useSearchParams();
  const sessions = params.get('tab') === 'sessions';
  const stats = params.get('tab') === 'stats';
  const materials = params.get('tab') === 'materials';
  const assignments = !materials && (!teacher || params.get('tab') === 'assignments');
  const [item, setItem] = useState(null);
  const [members, setMembers] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [memberDialog, setMemberDialog] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    api.get(`/classes/${id}`, options).then(({ data }) => setItem(data.data))
      .catch((requestError) => { if (!controller.signal.aborted) setError(errorMessage(requestError)); });
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (!teacher) return;
    const controller = new AbortController();
    api.get(`/classes/${id}/members`, { signal: controller.signal })
      .then(({ data }) => { setMembers(data.data); setError(''); })
      .catch((requestError) => { if (!controller.signal.aborted) setError(errorMessage(requestError)); });
    return () => controller.abort();
  }, [id, revision, teacher]);

  return (
    <>
      <Link to={teacher ? '/teacher' : '/student'} className="text-sm font-medium text-primary">← {teacher ? 'Lớp tôi dạy' : 'Lớp đã tham gia'}</Link>
      <h1 className="mt-4 text-2xl font-semibold">{item?.name || 'Chi tiết lớp'}</h1>
      {item && <p className="mt-1 text-muted">{item.subject} · {item.classCode}</p>}
      {!teacher && <Checkin compact />}
      {!teacher && item && <Link to={'/student/classes/' + id + '/grades'} className="mt-3 inline-block text-primary underline">Bảng điểm</Link>}
      <div role="tablist" aria-label="Chi tiết lớp" className="mt-6 border-b">
        {teacher && <><button type="button" id="members-tab" role="tab" aria-selected={!sessions && !stats && !assignments && !materials} aria-controls="members-panel"
          onClick={() => setParams({})} className="px-4 py-2 aria-selected:border-b-2 aria-selected:border-primary aria-selected:text-primary">Thành viên</button>
        <button type="button" id="sessions-tab" role="tab" aria-selected={sessions} aria-controls="sessions-panel"
          onClick={() => setParams({ tab: 'sessions' })} className="px-4 py-2 aria-selected:border-b-2 aria-selected:border-primary aria-selected:text-primary">Buổi học</button>
        <button type="button" id="stats-tab" role="tab" aria-selected={stats} aria-controls="stats-panel"
          onClick={() => setParams({ tab: 'stats' })} className="px-4 py-2 aria-selected:border-b-2 aria-selected:border-primary aria-selected:text-primary">Thống kê</button></>}
        <button type="button" id="assignments-tab" role="tab" aria-selected={assignments} aria-controls="assignments-panel"
          onClick={() => setParams({ tab: 'assignments' })} className="px-4 py-2 aria-selected:border-b-2 aria-selected:border-primary aria-selected:text-primary">Bài tập</button>
        <button type="button" id="materials-tab" role="tab" aria-selected={materials} aria-controls="materials-panel"
          onClick={() => setParams({ tab: 'materials' })} className="px-4 py-2 aria-selected:border-b-2 aria-selected:border-primary aria-selected:text-primary">Tài liệu</button>
      </div>
      <section hidden={!teacher || sessions || stats || assignments || materials} id="members-panel" role="tabpanel" aria-labelledby="members-tab" className="mt-4">
        {members && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p>{members.length} sinh viên</p>
            <Button onClick={() => setImportOpen(true)}>Nhập danh sách</Button>
            <Button onClick={() => setMemberDialog({})}>Thêm học sinh</Button>
          </div>
        )}
        {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
        {members ? <MembersTable members={members} onEdit={setMemberDialog}
          onDelete={(member) => setMemberDialog({ ...member, remove: true })} /> : !error && <p role="status">Đang tải danh sách…</p>}
      </section>
      <section hidden={!sessions} id="sessions-panel" role="tabpanel" aria-labelledby="sessions-tab" className="mt-4">
        {teacher && sessions && <ClassSessions classId={id} />}
      </section>
      <section hidden={!stats} id="stats-panel" role="tabpanel" aria-labelledby="stats-tab" className="mt-4">
        {teacher && stats && <ClassStats classId={id} />}
      </section>
      <section hidden={!assignments} id="assignments-panel" role="tabpanel" aria-labelledby="assignments-tab" className="mt-4">
        {assignments && <ClassAssignments classId={id} teacher={teacher} />}
      </section>
      {importOpen && <ImportStudentsModal classId={id} onClose={() => setImportOpen(false)} onImported={() => setRevision((current) => current + 1)} />}
      {memberDialog && <MemberModal classId={id} member={memberDialog} onClose={() => setMemberDialog(null)}
        onSaved={() => { setMemberDialog(null); setRevision((current) => current + 1); }} />}
      <section hidden={!materials} id="materials-panel" role="tabpanel" aria-labelledby="materials-tab" className="mt-4">
        {materials && <MaterialList classId={id} teacher={teacher} />}
      </section>
    </>
  );
}
