import { useState } from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const BRAND_ICON_SRC =
  '/assets/aistudio/8fcc4483-65b0-4587-970e-6edcd068f41b_69f785e0.jpeg';

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  const frameClass =
    size === 'sm'
      ? 'w-10 h-10 rounded-lg p-0.5'
      : size === 'lg'
        ? 'w-28 h-28 rounded-2xl p-1.5'
        : 'w-14 h-14 rounded-xl p-1';

  if (imgError) {
    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${frameClass} shrink-0`}
      >
        <rect width="40" height="40" rx="10" fill="#1D4ED8" />
        <path
          d="M11 11.5C11 10.6716 11.6716 10 12.5 10H21.5L29 17.5V28.5C29 29.3284 28.3284 30 27.5 30H12.5C11.6716 30 11 29.3284 11 28.5V11.5Z"
          fill="#FFFFFF"
        />
        <rect x="14.5" y="19.5" width="11" height="2.2" rx="1.1" fill="#1E3A8A" />
        <rect x="14.5" y="23.5" width="7.5" height="2.2" rx="1.1" fill="#D97706" />
      </svg>
    );
  }

  return (
    <div
      className={`${frameClass} shrink-0 overflow-hidden bg-white border border-blue-200/80 shadow-sm select-none flex items-center justify-center`}
    >
      <img
        src={BRAND_ICON_SRC}
        alt="Logo ArsipTU SMK Negeri 8 Padjajaran"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}
