import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import Button from './Button.jsx';

export default function ClassCard({ item, onEdit, onDelete }) {
  const joinUrl = new URL('/student', window.location.origin);
  joinUrl.searchParams.set('join', item.classCode);
  return (
    <article className="min-w-0 rounded-card border bg-surface p-5">
      <h2 className="break-words text-lg font-semibold text-primary">{item.name}</h2>
      <p className="mb-3 break-words text-muted">{item.subject}</p>
      <p>Mã lớp <strong className="font-mono tracking-wider">{item.classCode}</strong></p>
      <p>{item.totalSessions} buổi</p>
      {!onEdit && <Link to={'/student/classes/' + item.id} className="mt-3 inline-block font-medium text-primary">Bài tập</Link>}
      {onEdit && (
        <>
          <QRCodeSVG className="my-4" value={joinUrl.href} size={112} title={`QR tham gia lớp ${item.classCode}`} />
          <div className="flex flex-wrap gap-2">
            <Link to={`/teacher/classes/${item.id}`} className="rounded-button border px-3 py-2 font-medium text-primary">Thành viên</Link>
            <Button onClick={onEdit}>Chỉnh sửa</Button>
            <button type="button" className="rounded-button border px-3 py-2 text-red-700" onClick={onDelete}>Xóa lớp</button>
          </div>
        </>
      )}
    </article>
  );
}
