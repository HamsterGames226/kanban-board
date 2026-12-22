import React from 'react';

function BrandLogo({ size = 28, className = '' }) {
  return (
    <img
      src="/favicon.svg"
      alt="TaskBoard"
      width={size}
      height={size}
      className={className}
      style={{
        width: size,
        height: size,
        display: 'block',
        flexShrink: 0,
        borderRadius: Math.round(size * 0.22),
      }}
    />
  );
}

export default BrandLogo;
