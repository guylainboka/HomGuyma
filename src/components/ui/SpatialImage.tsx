import React, { useState } from 'react';

interface SpatialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackGradient?: string;
}

export const SpatialImage: React.FC<SpatialImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  fallbackGradient = 'from-[#1D4ED8]/30 via-[#B7C4FF]/40 to-[#FAF8FF]',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-gradient-to-br ${fallbackGradient} flex items-center justify-center text-light-on-surface/70 dark:text-dark-on-surface/70 font-title font-semibold text-xs ${className}`}
      >
        {fallbackLabel || ''}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
