import { ImageAttachment } from '../types/providers';

// 支持的图片类型
export const SUPPORTED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
];

// 最大文件大小 (20MB)
export const MAX_IMAGE_SIZE = 20 * 1024 * 1024;

// 生成唯一ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// 验证文件类型
export function isValidImageType(mimeType: string): boolean {
  return SUPPORTED_IMAGE_TYPES.includes(mimeType);
}

// 验证文件大小
export function isValidImageSize(size: number): boolean {
  return size <= MAX_IMAGE_SIZE;
}

// 将 File 转换为 base64
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // 移除 data:image/xxx;base64, 前缀
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// 将 File 转换为 ImageAttachment
export async function fileToImageAttachment(
  file: File
): Promise<ImageAttachment> {
  if (!isValidImageType(file.type)) {
    throw new Error(`不支持的图片格式: ${file.type}`);
  }

  if (!isValidImageSize(file.size)) {
    throw new Error(
      `图片大小超过限制 (最大 ${MAX_IMAGE_SIZE / 1024 / 1024}MB)`
    );
  }

  const base64 = await fileToBase64(file);

  return {
    id: generateId(),
    mimeType: file.type,
    base64,
    fileName: file.name,
    size: file.size,
  };
}

// 从剪贴板读取图片
export async function getImageFromClipboard(
  event: ClipboardEvent
): Promise<File | null> {
  const items = event.clipboardData?.items;
  if (!items) return null;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      return file;
    }
  }

  return null;
}

// 压缩图片 (如果图片过大)
export function compressImage(
  base64: string,
  mimeType: string,
  maxWidth = 2048,
  maxHeight = 2048,
  quality = 0.9
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      // 计算缩放比例
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = width * ratio;
        height = height * ratio;
      }

      // 创建 canvas
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('无法创建 canvas context'));
        return;
      }

      // 绘制图片
      ctx.drawImage(img, 0, 0, width, height);

      // 转换为 base64
      const compressedBase64 = canvas.toDataURL(mimeType, quality);
      // 移除 data:image/xxx;base64, 前缀
      const result = compressedBase64.split(',')[1];
      resolve(result);
    };
    img.onerror = reject;
    img.src = `data:${mimeType};base64,${base64}`;
  });
}

// 格式化文件大小显示
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}
