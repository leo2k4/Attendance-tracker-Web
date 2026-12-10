import { useEffect, useEffectEvent, useId } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

export default function QRScanner({ onScan, onError }) {
  const id = useId();
  const scanned = useEffectEvent(onScan);
  const failed = useEffectEvent(onError);
  useEffect(() => {
    const scanner = new Html5Qrcode(id);
    let active = true;
    let captured = false;
    const started = Promise.resolve().then(() => active && scanner.start({ facingMode: { ideal: 'environment' } }, { fps: 10 }, (text) => {
      if (!active || captured) return;
      captured = true;
      const video = document.getElementById(id)?.querySelector('video');
      if (!video?.videoWidth) { failed('Camera chưa sẵn sàng để chụp ảnh.'); return; }
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!active) return;
        if (blob) scanned(text, blob);
        else failed('Không chụp được ảnh điểm danh.');
      }, 'image/jpeg', 0.7);
    }));
    started.catch(() => { if (active) failed('Không mở được camera. Hãy kiểm tra quyền camera và thiết bị.'); });
    return () => {
      active = false;
      started.then(() => { if (scanner.isScanning) return scanner.stop(); }).catch(() => {});
    };
  }, [id]);
  return <div id={id} className="overflow-hidden rounded-card" />;
}
