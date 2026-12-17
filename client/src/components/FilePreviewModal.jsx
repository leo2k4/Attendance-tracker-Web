import { useEffect, useState } from 'react';
import { api, errorMessage } from '../services/api.js';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

export default function FilePreviewModal({ name, path, publicUrl, privatePreview, onDownload, onClose }) {
  const pdf = /\.pdf$/i.test(name);
  const image = /\.(png|jpe?g)$/i.test(name);
  const office = /\.(docx?|pptx?|xlsx?)$/i.test(name);
  const [blobUrl, setBlobUrl] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const officeUrl = office && publicUrl && !publicUrl.includes('/authenticated/')
    ? 'https://view.officeapps.live.com/op/embed.aspx?src=' + encodeURIComponent(publicUrl) : '';
  const src = blobUrl || officeUrl;
  const note = privatePreview || (office && !officeUrl) ? 'Tệp này cần được lưu công khai để xem trước, vui lòng tải xuống.'
    : !pdf && !image && !office ? 'Định dạng này không hỗ trợ xem trước, vui lòng tải xuống.' : '';

  useEffect(() => {
    if (privatePreview || (!pdf && !image)) return;
    const controller = new AbortController();
    let url;
    api.get(path, { params: { inline: true }, responseType: 'blob', signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        const type = pdf ? 'application/pdf' : /\.png$/i.test(name) ? 'image/png' : 'image/jpeg';
        url = URL.createObjectURL(new Blob([data], { type }));
        setBlobUrl(url);
      }).catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [path, name, pdf, image, privatePreview]);

  return <Modal title="Xem trước tệp" onClose={onClose}>
    <p className="mb-2 break-all font-medium">{name}</p>
    {(note || error) && <p role="status">{error || note}</p>}
    {!note && !error && !loaded && <p role="status">Đang tải bản xem trước…</p>}
    {src && !error && (image
      ? <img src={src} alt={name} onLoad={() => setLoaded(true)} onError={() => setError('Không hiển thị được ảnh.')}
          className="max-h-[60vh] w-full object-contain" />
      : <iframe src={src} title={'Xem trước ' + name} onLoad={() => setLoaded(true)} className="h-[60vh] w-full" />)}
    <Button className="mt-3" onClick={onDownload}>Tải xuống</Button>
  </Modal>;
}
