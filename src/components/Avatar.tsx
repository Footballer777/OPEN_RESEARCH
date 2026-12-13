export function Avatar({
  name,
  accent = 'blue',
  size = 'md',
  src,
}: {
  name: string;
  accent?: string;
  size?: 'sm' | 'md' | 'lg';
  src?: string | null;
}) {
  const sizes = {
    sm: 'h-7 w-7 text-[10px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-base',
  };
  const palette: Record<string, string> = {
    blue: 'bg-blue-600',
    green: 'bg-emerald-600',
    amber: 'bg-amber-500',
    rose: 'bg-rose-600',
    slate: 'bg-slate-700',
    teal: 'bg-teal-600',
  };
  const letters = name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`shrink-0 rounded-full object-cover ${sizes[size]}`}
      />
    );
  }

  return (
    <span className={`grid shrink-0 place-items-center rounded-full font-bold text-white ${palette[accent] ?? palette.blue} ${sizes[size]}`}>
      {letters || '?'}
    </span>
  );
}
