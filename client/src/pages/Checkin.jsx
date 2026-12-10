import { useState } from 'react';
import Button from '../components/Button.jsx';
import QRScanner from '../components/QRScanner.jsx';
import { api, errorMessage } from '../services/api.js';

export default function Checkin() {
  const [phase, setPhase] = useState('idle');
  const [coords, setCoords] = useState(null);
  const [notice, setNotice] = useState(null);

  function fail(message) {
    setPhase('idle');
    setNotice({ message, error: true });
  }

  function start() {
    if (!window.isSecureContext) return fail('Camera và GPS cần HTTPS hoặc localhost.');
    if (!navigator.geolocation) return fail('Thiết bị không hỗ trợ GPS.');
    setNotice(null);
    setPhase('gps');
    navigator.geolocation.getCurrentPosition(({ coords: position }) => {
      setCoords(position);
      setPhase('scan');
    }, (error) => fail(error.code === 1 ? 'Bạn chưa cấp quyền vị trí. Hãy bật quyền GPS rồi thử lại.'
      : 'Không lấy được vị trí. Hãy bật GPS rồi thử lại.'), { enableHighAccuracy: true, timeout: 15000 });
  }

  async function scan(text, photo) {
    let payload;
    try { payload = JSON.parse(text); } catch { return fail('Mã QR điểm danh không hợp lệ.'); }
    if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(payload?.session_id)
        || !/^[a-f\d]{64}$/.test(payload?.qr_token)) return fail('Mã QR điểm danh không hợp lệ.');
    setPhase('sending');
    const form = new FormData();
    form.append('qr_token', payload.qr_token);
    form.append('lat', coords.latitude);
    form.append('lng', coords.longitude);
    form.append('accuracy', coords.accuracy);
    form.append('photo', photo, 'checkin.jpg');
    try {
      await api.post('/sessions/' + payload.session_id + '/checkin', form);
      setNotice({ message: 'Điểm danh thành công' });
      setPhase('idle');
    } catch (error) { fail(errorMessage(error)); }
  }

  return <section className="mx-auto max-w-lg space-y-4">
    <h1 className="text-2xl font-semibold">Điểm danh</h1>
    {phase === 'idle' && <Button onClick={start}>Điểm danh</Button>}
    {phase === 'gps' && <p role="status">Đang lấy vị trí…</p>}
    {phase === 'sending' && <p role="status">Đang gửi điểm danh…</p>}
    {phase === 'scan' && <>
      <p>Đưa mã QR của giảng viên vào khung hình.</p>
      <QRScanner onScan={scan} onError={fail} />
      <Button onClick={() => setPhase('idle')}>Dừng quét</Button>
    </>}
    {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-red-700' : 'text-green-700'}>{notice.message}</p>}
  </section>;
}
