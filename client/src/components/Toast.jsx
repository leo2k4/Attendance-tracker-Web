export default function Toast({ notice, onClose }) {
  if (!notice) return null;
  return (
    <div className="fixed inset-x-4 bottom-4 z-10 mx-auto flex max-w-lg items-center justify-between gap-4 rounded-card bg-slate-900 p-4 text-white shadow-lg">
      <span role={notice.error ? 'alert' : 'status'}>{notice.message}</span>
      <button type="button" onClick={onClose} className="text-sm">Đóng</button>
    </div>
  );
}
