import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import Modal from './Modal.jsx';
import { Link } from 'react-router-dom';
import Button from './Button.jsx';
import { facultyLabel } from '../constants/faculties.js';

export default function ClassCard({ item, onEdit, onDelete }) {
  const [showCode, setShowCode] = useState(false);
  const joinUrl = new URL('/student', window.location.origin);
  joinUrl.searchParams.set('join', item.classCode);
  return (
    <article className="min-w-0 rounded-card border bg-surface p-5">
      <h3 className="break-words text-lg font-semibold text-primary">{item.name}</h3>
      <p className="break-words text-sm">{facultyLabel(item.faculty)}</p>
      <p className="mb-3 break-words text-muted">{item.subject}</p>
      <p>Mã lớp <strong className="font-mono tracking-wider">{item.classCode}</strong></p>
      <p>{item.totalSessions} buổi</p>
      {item._count && <p>{item._count.members} thành viên</p>}
      {!onEdit && <Link to={'/student/classes/' + item.id} className="mt-3 inline-block font-medium text-primary">Bài tập</Link>}
      {onEdit && (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => setShowCode(true)}>Mã tham gia</Button>
            <Link to={`/teacher/classes/${item.id}`} className="rounded-button border px-3 py-2 font-medium text-primary">Thành viên</Link>
            <Button onClick={onEdit}>Chỉnh sửa</Button>
            <button type="button" className="rounded-button border px-3 py-2 text-red-700" onClick={onDelete}>Xóa lớp</button>
          </div>
        </>
      )}
      {showCode && <Modal title="Mã tham gia" onClose={() => setShowCode(false)}>
        <p className="text-center font-mono text-2xl">{item.classCode}</p>
        <QRCodeSVG className="mx-auto my-4 h-auto max-w-full" value={joinUrl.href} size={224} marginSize={4} title="QR tham gia lớp" />
      </Modal>}
    </article>
  );
}
