import type { CapturePhoto } from '@/types/pet';

export async function compressPhoto(source: File | string, capturedAt: string): Promise<CapturePhoto> {
  const isFile = typeof source !== 'string';
  const url = isFile ? URL.createObjectURL(source) : source;
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error('当前图片格式暂无法解析，请改选 JPG / PNG 照片或直接拍照。');
    }
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('当前浏览器无法压缩照片，请换一个浏览器再试。');
    const jpeg = (maxEdge: number, quality: number) => {
      const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', quality);
    };
    return { imageBase64: jpeg(1024, 0.82), thumbnail: jpeg(480, 0.75), capturedAt };
  } finally {
    if (isFile) URL.revokeObjectURL(url);
  }
}
