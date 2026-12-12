export function Avatar({
  name,
  accent = 'blue',
  size = 'md',
}: {
  name: string;
  accent?: string;
  size?: 'sm' | 'md' | 'lg';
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

  return (
    <span className={`grid shrink-0 place-items-center rounded-full font-bold text-white ${palette[accent] ?? palette.blue} ${sizes[size]}`}>
      {letters || '?'}
    </span>
  );
}
