import { useEffect, useEffectEvent, useRef } from 'react';
import jsQR from 'jsqr';

export default function QRScanner({ stream, onScan, onError }) {
  const videoRef = useRef(null);
  const scanned = useEffectEvent(onScan);
  const failed = useEffectEvent(onError);

  useEffect(() => {
    const video = videoRef.current;
    video.srcObject = stream;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    let timer;
    let active = true;

    function scan() {
      try {
        if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
          const scale = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const frame = context.getImageData(0, 0, canvas.width, canvas.height);
          const result = jsQR(frame.data, frame.width, frame.height);
          if (result) {
            canvas.toBlob((blob) => {
              if (!active) return;
              if (blob) scanned(result.data, blob);
              else failed('Không chụp được ảnh điểm danh.');
            }, 'image/jpeg', 0.7);
            return;
          }
        }
        timer = window.setTimeout(scan, 100);
      } catch {
        failed('Không đọc được hình ảnh từ camera.');
      }
    }

    video.play().then(() => { if (active) scan(); }).catch(() => {
      if (active) failed('Không phát được hình ảnh từ camera. Hãy thử mở lại.');
    });
    return () => {
      active = false;
      window.clearTimeout(timer);
      video.srcObject = null;
    };
  }, [stream]);

  return <video ref={videoRef} autoPlay muted playsInline className="w-full rounded-card bg-black" />;
}
