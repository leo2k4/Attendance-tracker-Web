import { useCallback, useEffect, useRef, useState } from 'react';
import Button from '../components/Button.jsx';
import QRScanner from '../components/QRScanner.jsx';
import { api, errorMessage } from '../services/api.js';

const cameraErrors = {
  NotAllowedError: 'Quyền camera bị từ chối. Hãy cho phép camera trong cài đặt trang rồi thử lại.',
  NotFoundError: 'Không tìm thấy camera trên thiết bị.',
  NotReadableError: 'Không đọc được camera. Hãy đóng ứng dụng hoặc tab đang dùng camera rồi thử lại.',
  SecurityError: 'Camera bị chặn bởi chính sách của trình duyệt hoặc thiết bị.',
};

export default function Checkin() {
  const [phase, setPhase] = useState('idle');
  const [coords, setCoords] = useState(null);
  const [notice, setNotice] = useState(null);
  const [stream, setStream] = useState(null);
  const currentStream = useRef(null);
  const attempt = useRef(0);
  const stopCamera = useCallback(() => {
    attempt.current += 1;
    currentStream.current?.getTracks().forEach((track) => track.stop());
    currentStream.current = null;
  }, []);

  useEffect(() => {
    function leave() {
      stopCamera();
      setStream(null);
      setPhase('idle');
    }
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      stopCamera();
    };
  }, [stopCamera]);

  function fail(message) {
    stopCamera();
    setStream(null);
    setPhase('idle');
    setNotice({ message, error: true });
  }

  async function start() {
    if (!window.isSecureContext) return fail('Camera và GPS cần HTTPS hoặc localhost.');
    if (!navigator.geolocation) return fail('Thiết bị không hỗ trợ GPS.');
    if (!navigator.mediaDevices?.getUserMedia) return fail('Trình duyệt này không hỗ trợ mở camera.');
    const policy = document.permissionsPolicy ?? document.featurePolicy;
    if (policy?.allowsFeature('camera') === false) return fail(cameraErrors.SecurityError);
    const request = ++attempt.current;
    setNotice(null);
    setPhase('camera');
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } }, audio: false,
      });
      if (request !== attempt.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      currentStream.current = media;
      setStream(media);
    } catch (error) {
      if (request === attempt.current) fail(cameraErrors[error.name] ?? 'Không mở được camera. Hãy thử lại.');
      return;
    }
    setPhase('gps');
    navigator.geolocation.getCurrentPosition(({ coords: position }) => {
      if (request !== attempt.current) return;
      setCoords(position);
      setPhase('scan');
    }, (error) => {
      if (request === attempt.current) fail(error.code === 1 ? 'Bạn chưa cấp quyền vị trí. Hãy bật quyền GPS rồi thử lại.'
        : 'Không lấy được vị trí. Hãy bật GPS rồi thử lại.');
    }, { enableHighAccuracy: true, timeout: 15000 });
  }

  async function scan(text, photo) {
    let payload;
    try { payload = JSON.parse(text); } catch { return fail('Mã QR điểm danh không hợp lệ.'); }
    if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(payload?.session_id)
        || !/^[a-f\d]{64}$/.test(payload?.qr_token)) return fail('Mã QR điểm danh không hợp lệ.');
    setPhase('sending');
    stopCamera();
    setStream(null);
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
    {phase === 'idle' && <Button onClick={start}>Quét mã điểm danh</Button>}
    {phase === 'camera' && <p role="status">Đang mở camera…</p>}
    {phase === 'gps' && <p role="status">Đang lấy vị trí…</p>}
    {phase === 'sending' && <p role="status">Đang gửi điểm danh…</p>}
    {phase === 'scan' && <>
      <p>Đưa mã QR của giảng viên vào khung hình.</p>
      <QRScanner stream={stream} onScan={scan} onError={fail} />
    </>}
    {['camera', 'gps', 'scan'].includes(phase) && <Button onClick={() => {
      stopCamera();
      setStream(null);
      setPhase('idle');
    }}>Dừng quét</Button>}
    {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-red-700' : 'text-green-700'}>{notice.message}</p>}
  </section>;
}
