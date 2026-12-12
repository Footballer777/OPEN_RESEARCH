export function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const ACCENT_COLORS: Record<string, { bg: string; ring: string; text: string }> = {
  blue: { bg: 'bg-blue-600', ring: 'ring-blue-400', text: 'text-blue-700' },
  green: { bg: 'bg-emerald-600', ring: 'ring-emerald-400', text: 'text-emerald-700' },
  amber: { bg: 'bg-amber-500', ring: 'ring-amber-400', text: 'text-amber-700' },
  rose: { bg: 'bg-rose-600', ring: 'ring-rose-400', text: 'text-rose-700' },
  slate: { bg: 'bg-slate-700', ring: 'ring-slate-400', text: 'text-slate-700' },
  teal: { bg: 'bg-teal-600', ring: 'ring-teal-400', text: 'text-teal-700' },
};

export function accentOf(accent: string) {
  return ACCENT_COLORS[accent] ?? ACCENT_COLORS.blue;
}
