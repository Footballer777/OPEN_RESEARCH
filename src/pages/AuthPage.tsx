import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { navigate } from '@/components/Link';
import { Logo } from '@/components/Logo';
import { Mail, Lock, User as UserIcon, Loader2, FlaskConical, Trophy, Users, Camera } from 'lucide-react';

const ACCENTS = ['blue', 'green', 'amber', 'rose', 'slate', 'teal'];
const LEVELS = ['high school', 'undergraduate', 'graduate', 'PhD'];

async function fileToDataUrl(file: File): Promise<string> {
  // Resize to a small square in-browser so it stores compactly as base64.
  const img = document.createElement('img');
  const raw = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = raw;
  });
  const canvas = document.createElement('canvas');
  const size = 128;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return raw;
  const scale = Math.max(size / img.width, size / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  return canvas.toDataURL('image/jpeg', 0.8);
}

export function AuthPage({ initialMode = 'signin' }: { initialMode?: 'signin' | 'signup' }) {
  const { refreshProfile } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [level, setLevel] = useState('high school');
  const [accent, setAccent] = useState('blue');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);

    if (mode === 'signup') {
      const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (clean.length < 3) {
        setError('Username must be at least 3 characters (letters, numbers, underscores).');
        setBusy(false);
        return;
      }
      const { data: existing } = await supabase.from('profiles').select('id').eq('username', clean).maybeSingle();
      if (existing) {
        setError('That username is taken. Try another.');
        setBusy(false);
        return;
      }
      const { data, error: signUpError } = await supabase.auth.signUp({ email: email.trim(), password });
      if (signUpError) {
        setError(
          signUpError.message.includes('already')
            ? 'An account with that email already exists. Try signing in.'
            : signUpError.message,
        );
        setBusy(false);
        return;
      }
      if (data.user) {
        const { error: profileError } = await supabase.from('profiles').insert({
          id: data.user.id,
          username: clean,
          display_name: displayName.trim() || clean,
          level,
          accent,
          avatar_url: avatarUrl || null,
        });
        if (profileError) setError('Account created, but setting up your profile failed. You can edit it later.');
        await refreshProfile();
      }
      navigate('/community');
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) {
        setError(signInError.message.includes('Invalid') ? 'Wrong email or password.' : signInError.message);
        setBusy(false);
        return;
      }
      navigate('/');
    }
    setBusy(false);
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      {/* Left: story panel */}
      <div className="relative hidden flex-1 overflow-hidden bg-gradient-to-br from-sky-700 via-blue-800 to-sky-900 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl" />
        <Logo dark />
        <div>
          <h2 className="font-heading text-4xl font-black leading-tight text-white">
            One account.
            <br />
            Your whole research life.
          </h2>
          <ul className="mt-8 space-y-4">
            {[
              { icon: FlaskConical, text: 'Explore topics tuned to your level, high school through PhD' },
              { icon: Trophy, text: 'Bookmark competitions, programs, and internships into a shortlist' },
              { icon: Users, text: 'Post, vote, and get real feedback from the community' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-sky-100">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-teal-300" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-sky-200/70">Free forever for students. No credit card, no spam.</p>
      </div>

      {/* Right: form */}
      <div className="flex flex-1 items-center justify-center bg-white px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex gap-1 rounded-full bg-slate-100 p-1">
            {(['signin', 'signup'] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setError('');
                  setNotice('');
                }}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
                  mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {m === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <h1 className="font-heading text-2xl font-black text-slate-900">
            {mode === 'signin' ? 'Welcome back' : 'Join OPEN'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {mode === 'signin' ? 'Sign in to your research workspace.' : 'Pick a username — this is how the community will know you.'}
          </p>

          <form className="mt-6 space-y-4" onSubmit={submit}>
            {mode === 'signup' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">Username</span>
                    <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-sky-400 focus-within:bg-white">
                      <UserIcon className="h-4 w-4 text-slate-400" />
                      <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="curious_scientist"
                        required
                        className="w-full bg-transparent py-2.5 pl-2 text-sm outline-none"
                      />
                    </div>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">Display name</span>
                    <input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:bg-white"
                    />
                  </label>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-slate-600">Your level</span>
                  <div className="flex flex-wrap gap-1.5">
                    {LEVELS.map((l) => (
                      <button
                        type="button"
                        key={l}
                        onClick={() => setLevel(l)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          level === l ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {l.charAt(0).toUpperCase() + l.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-slate-600">Profile picture (optional)</span>
                  <label className="flex w-fit cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition hover:border-sky-300 hover:bg-sky-50">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar preview" className="h-10 w-10 rounded-full object-cover" />
                    ) : (
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-200 text-slate-400">
                        <Camera className="h-4 w-4" />
                      </span>
                    )}
                    <span className="text-xs font-medium text-slate-600">{avatarUrl ? 'Change photo' : 'Upload a photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          setAvatarUrl(await fileToDataUrl(f));
                        } catch {
                          setError('Could not read that image. Try a different file.');
                        }
                      }}
                    />
                  </label>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-slate-600">Avatar color</span>
                  <div className="flex gap-2">
                    {ACCENTS.map((a) => (
                      <button
                        type="button"
                        key={a}
                        onClick={() => setAccent(a)}
                        aria-label={a}
                        className={`h-7 w-7 rounded-full transition ${
                          ['blue', 'green', 'amber', 'rose', 'slate', 'teal'].includes(a)
                            ? a === 'blue'
                              ? 'bg-blue-600'
                              : a === 'green'
                                ? 'bg-emerald-600'
                                : a === 'amber'
                                  ? 'bg-amber-500'
                                  : a === 'rose'
                                    ? 'bg-rose-600'
                                    : a === 'slate'
                                      ? 'bg-slate-700'
                                      : 'bg-teal-600'
                            : ''
                        } ${accent === a ? 'ring-2 ring-slate-900 ring-offset-2' : ''}`}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Email</span>
              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-sky-400 focus-within:bg-white">
                <Mail className="h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@school.edu"
                  required
                  className="w-full bg-transparent py-2.5 pl-2 text-sm outline-none"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Password</span>
              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-sky-400 focus-within:bg-white">
                <Lock className="h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                  required
                  minLength={6}
                  className="w-full bg-transparent py-2.5 pl-2 text-sm outline-none"
                />
              </div>
            </label>

            {error && <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
            {notice && <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">{notice}</p>}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-900 py-3 text-sm font-bold text-white transition hover:bg-sky-800 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'signin' ? 'Sign in' : 'Create my account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            {mode === 'signin' ? "New to OPEN? Switch to 'Create account' above." : 'Already have an account? Switch to Sign in.'}
          </p>
        </div>
      </div>
    </div>
  );
}
