import { useState } from 'react';
import { ImageAttachment as ImageAttachmentType } from '../../types/providers';
import { X } from 'lucide-react';

interface ImageAttachmentProps {
  images: ImageAttachmentType[];
  className?: string;
}

export function ImageAttachment({ images, className = '' }: ImageAttachmentProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (images.length === 0) return null;

  return (
    <>
      <div className={`flex flex-wrap gap-2 ${className}`}>
        {images.map((image) => (
          <div
            key={image.id}
            className="relative rounded-lg overflow-hidden border border-gray-300 cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => setSelectedImage(`data:${image.mimeType};base64,${image.base64}`)}
          >
            <img
              src={`data:${image.mimeType};base64,${image.base64}`}
              alt={image.fileName || 'attachment'}
              className="max-w-xs max-h-48 object-contain"
            />
          </div>
        ))}
      </div>

      {/* 图片预览弹窗 */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <button
            onClick={() => setSelectedImage(null)}
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
          >
            <X size={24} />
          </button>
          <img
            src={selectedImage}
            alt="preview"
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
