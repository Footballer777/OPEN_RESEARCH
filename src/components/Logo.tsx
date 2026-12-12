import { Link } from './Link';

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className={`flex items-center gap-2 ${dark ? 'text-white' : 'text-sky-950'}`}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-700 font-heading text-lg font-black text-white shadow-lg shadow-sky-900/20">
        O
      </span>
      <span className="font-heading text-2xl font-black tracking-tight">OPEN</span>
    </Link>
  );
}
