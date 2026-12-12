import { useEffect, useState } from 'react';
import { Link, navigate } from './Link';
import { Logo } from './Logo';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { accentOf, initials } from '@/lib/utils';
import { Menu, X, ChevronDown, Atom, Trophy, Bot, Users, LayoutGrid, Sparkles, GraduationCap } from 'lucide-react';

const NAV = [
  { to: '/', label: 'Home', icon: Sparkles },
  { to: '/explore', label: 'Explore', icon: Atom },
  { to: '/opportunities', label: 'Opportunities', icon: Trophy },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/community', label: 'Community', icon: Users },
  { to: '/mentors', label: 'Mentors', icon: GraduationCap },
  { to: '/workspace', label: 'Workspace', icon: LayoutGrid },
];

export function Navbar() {
  const { session, profile, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = window.location.pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setUserMenu(false);
  }, [path]);

  const accent = profile ? accentOf(profile.accent) : accentOf('blue');

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-all duration-300 ${
        scrolled
          ? 'border-slate-200 bg-white/90 shadow-sm backdrop-blur-xl'
          : 'border-transparent bg-white/60 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = path === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-sky-100 text-sky-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-full bg-slate-200" />
          ) : session ? (
            <div className="relative">
              <button
                onClick={() => setUserMenu((v) => !v)}
                className={`flex items-center gap-2 rounded-full p-1 pr-3 ring-2 ${accent.ring} transition hover:scale-[1.02]`}
              >
                <span className={`grid h-8 w-8 place-items-center rounded-full ${accent.bg} text-xs font-bold text-white`}>
                  {initials(profile?.display_name || profile?.username || session.user.email?.slice(0, 2) || '?')}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-500" />
              </button>
              {userMenu && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {profile?.display_name || profile?.username || session.user.email}
                    </p>
                    <p className="truncate text-xs text-slate-500">@{profile?.username ?? session.user.email}</p>
                  </div>
                  <button
                    onClick={async () => {
                      await supabase.auth.signOut();
                      navigate('/');
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-rose-600 transition hover:bg-rose-50"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth"
                className="hidden rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:block"
              >
                Sign in
              </Link>
              <Link
                to="/auth?mode=signup"
                className="rounded-full bg-sky-900 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-sky-900/20 transition hover:bg-sky-800 hover:shadow-lg"
              >
                Get started
              </Link>
            </div>
          )}

          <button
            className="grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = path === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                  active ? 'bg-sky-50 text-sky-900' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
                {label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
