import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import Modal from './Modal.jsx';
import { Link } from 'react-router-dom';
import Button from './Button.jsx';
import { facultyLabel } from '../constants/faculties.js';

const bannerColors = ['bg-blue-800', 'bg-teal-800', 'bg-indigo-800', 'bg-sky-800'];

export default function ClassCard({ item, onEdit, onDelete }) {
  const [showCode, setShowCode] = useState(false);
  const joinUrl = new URL('/student', window.location.origin);
  joinUrl.searchParams.set('join', item.classCode);
  return (
    <article className="min-w-0 rounded-card border bg-surface">
      <div className={`min-h-28 rounded-t-card p-5 text-white ${bannerColors[(item.classCode?.charCodeAt(0) || 0) % bannerColors.length]}`}>
        <h3 className="break-words text-xl font-semibold">{item.name}</h3>
        <p className="mt-1 break-words text-sm text-blue-50">{facultyLabel(item.faculty)}</p>
      </div>
      <div className="space-y-1 p-5">
      <p className="break-words text-muted">{item.subject}</p>
      {!onEdit && item.teacher?.fullName && <p className="break-words text-sm">Giảng viên {item.teacher.fullName}</p>}
      <p>Mã lớp <strong className="font-mono tracking-wider">{item.classCode}</strong></p>
      <p>{item.totalSessions} buổi</p>
      {item._count && <p>{item._count.members} thành viên</p>}
      {!onEdit && <Link to={'/student/classes/' + item.id} className="mt-3 inline-flex min-h-11 items-center font-medium text-primary">Vào lớp</Link>}
      {onEdit && (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => setShowCode(true)}>Mã tham gia</Button>
            <Link to={`/teacher/classes/${item.id}`} className="inline-flex min-h-11 items-center rounded-button border px-3 font-medium text-primary">Vào lớp</Link>
            <Link to={`/teacher/classes/${item.id}`} className="inline-flex min-h-11 items-center rounded-button border px-3 font-medium text-primary">Thành viên</Link>
            <Button onClick={onEdit}>Chỉnh sửa</Button>
            <button type="button" className="rounded-button border px-3 py-2 text-red-700" onClick={onDelete}>Xóa lớp</button>
          </div>
        </>
      )}
      {showCode && <Modal title="Mã tham gia" onClose={() => setShowCode(false)}>
        <p className="text-center font-mono text-2xl">{item.classCode}</p>
        <QRCodeSVG className="mx-auto my-4 h-auto max-w-full" value={joinUrl.href} size={224} marginSize={4} title="QR tham gia lớp" />
      </Modal>}
      </div>
    </article>
  );
}
