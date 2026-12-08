interface CompanyLogoProps {
  monogram: string;
  color: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CompanyLogo({ monogram, color, name, size = 'md' }: CompanyLogoProps) {
  const dimensions =
    size === 'sm'
      ? 'w-9 h-9 text-xs rounded-md'
      : size === 'lg'
        ? 'w-14 h-14 text-base rounded-lg'
        : 'w-11 h-11 text-sm rounded-lg';

  return (
    <div
      className={`${dimensions} shrink-0 flex items-center justify-center font-display font-bold tracking-tight text-white border border-black/10 select-none`}
      style={{ backgroundColor: color || '#1E3A8A' }}
      aria-label={`${name} emblem`}
    >
      {monogram}
    </div>
  );
}
