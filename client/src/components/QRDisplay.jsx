import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api, errorMessage } from '../services/api.js';

export default function QRDisplay({ sessionId }) {
  const [qr, setQr] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function refresh() {
      try {
        const { data } = await api.get('/sessions/' + sessionId + '/qr', { signal: controller.signal });
        if (controller.signal.aborted) return;
        const { token, expires_at: expiresAt, seconds_left: secondsLeft } = data.data;
        const absoluteRemaining = Date.parse(expiresAt) - Date.now();
        const duration = absoluteRemaining > (secondsLeft - 2) * 1000 && absoluteRemaining <= secondsLeft * 1000
          ? Math.max(0, absoluteRemaining) : secondsLeft * 1000;
        const deadline = performance.now() + duration;
        setQr(token);
        function tick() {
          const remaining = Math.max(0, deadline - performance.now());
          setSeconds(Math.ceil(remaining / 1000));
          if (remaining > 0) timer = setTimeout(tick, Math.min(200, remaining));
          else {
            setQr(null);
            refresh();
          }
        }
        tick();
      } catch (requestError) {
        if (!controller.signal.aborted) setError(errorMessage(requestError));
      }
    }
    refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [sessionId, retry]);

  if (error) return <div role="alert">{error} <button className="text-primary underline" onClick={() => { setError(''); setRetry((value) => value + 1); }}>Thử lại</button></div>;
  if (!qr) return <p role="status">Đang lấy mã QR…</p>;
  const clock = [Math.floor(seconds / 60), seconds % 60].map((value) => String(value).padStart(2, '0')).join(':');
  return (
    <div className="mt-4 grid justify-items-center gap-3 rounded-card border bg-white p-4">
      <QRCodeSVG value={JSON.stringify({ session_id: sessionId, qr_token: qr })} size={240} marginSize={4}
        className="h-auto max-w-full" title="Mã QR điểm danh" />
      <p role="timer" className="font-mono text-xl tabular-nums">{clock}</p>
    </div>
  );
}
