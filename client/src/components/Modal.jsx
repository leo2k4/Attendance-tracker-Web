import { useEffect, useRef } from 'react';

export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby="modal-title" className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-card p-4 backdrop:bg-slate-950/50 sm:p-6"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="modal-title" className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={onClose} className="text-sm text-primary">Đóng</button>
      </div>
      {children}
    </dialog>
  );
}
