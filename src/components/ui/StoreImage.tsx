import React, { useState } from 'react';
import { Package } from 'lucide-react';

type StoreImageProps = {
  src: string;
  alt: string;
  className?: string;
  fit?: 'contain' | 'cover';
  loading?: 'eager' | 'lazy';
};

export const StoreImage: React.FC<StoreImageProps> = ({
  src,
  alt,
  className = '',
  fit = 'contain',
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-8 h-8 mb-1.5 text-slate-400" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-500 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${fit === 'cover' ? 'object-cover' : 'object-contain'} ${className}`}
    />
  );
};
