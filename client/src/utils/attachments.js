import { SERVER_URL } from './api';

export function getFileUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const base = SERVER_URL.replace(/\/$/, '');
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

export function isImageFile(mimeType = '', url = '') {
  if (mimeType && mimeType.startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|svg|bmp)(\?.*)?$/i.test(url || '');
}

export function formatFileSize(bytes = 0) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
