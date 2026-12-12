import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Link } from '@/components/Link';
import { LayoutGrid, Plus, Trash2, Play, Pause, RotateCcw, CheckCircle2, Circle, CalendarClock, Bookmark, AlarmClock, X } from 'lucide-react';

type Task = {
  id: string;
  title: string;
  due_date: string | null;
  done: boolean;
};

const PRESETS = [
  { mins: 25, label: 'Focus 25' },
  { mins: 50, label: 'Deep 50' },
  { mins: 15, label: 'Sprint 15' },
  { mins: 5, label: 'Break 5' },
];

function dueLabel(due: string): { text: string; tone: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = Math.round((new Date(due + 'T00:00:00').getTime() - today.getTime()) / 864e5);
  if (d < 0) return { text: `${Math.abs(d)}d overdue`, tone: 'text-rose-600 font-bold' };
  if (d === 0) return { text: 'Due today', tone: 'text-orange-600 font-bold' };
  if (d === 1) return { text: 'Due tomorrow', tone: 'text-amber-600 font-bold' };
  if (d <= 7) return { text: `Due in ${d} days`, tone: 'text-slate-500' };
  return { text: new Date(due + 'T00:00:00').toLocaleDateString(), tone: 'text-slate-400' };
}

export function WorkspacePage() {
  const { session } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');

  const [minutes, setMinutes] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [savedOpps, setSavedOpps] = useState<{ slug: string; title: string; deadline: string | null }[]>([]);

  useEffect(() => {
    const key = 'open_sessions_' + new Date().toDateString();
    setSessions(+(localStorage.getItem(key) ?? 0));
  }, []);

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          setRunning(false);
          if (minutes > 5) {
            setSessions((s) => {
              const n = s + 1;
              localStorage.setItem('open_sessions_' + new Date().toDateString(), String(n));
              return n;
            });
          }
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [running, minutes]);

  useEffect(() => {
    if (!session) {
      setTasks([]);
      setSavedOpps([]);
      return;
    }
    supabase.from('tasks').select('*').order('done').order('due_date', { ascending: true }).then(({ data }) => {
      if (data) setTasks(data);
    });
    supabase.from('saved_opportunities').select('slug, title, deadline').order('created_at', { ascending: false }).then(({ data }) => {
      if (data) setSavedOpps(data);
    });
  }, [session]);

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !title.trim()) return;
    const { data } = await supabase
      .from('tasks')
      .insert({ title: title.trim(), due_date: due || null })
      .select();
    if (data) {
      setTasks((ts) => [...ts, ...(data as never)]);
      setTitle('');
      setDue('');
    }
  }

  async function toggleTask(t: Task) {
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
    await supabase.from('tasks').update({ done: !t.done }).eq('id', t.id);
  }

  async function deleteTask(id: string) {
    setTasks((ts) => ts.filter((x) => x.id !== id));
    await supabase.from('tasks').delete().eq('id', id);
  }

  const total = minutes * 60;
  const progress = ((total - left) / total) * 100;
  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const openTasks = tasks.filter((t) => !t.done);

  const upcomingDeadlines = savedOpps
    .filter((o) => o.deadline)
    .map((o) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const days = Math.round((new Date(o.deadline! + 'T00:00:00').getTime() - today.getTime()) / 864e5);
      return { ...o, days };
    })
    .sort((a, b) => a.days - b.days);
  const urgent = upcomingDeadlines.filter((d) => d.days <= 14);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-100 text-teal-700">
          <LayoutGrid className="h-6 w-6" />
        </span>
        <div>
          <h1 className="font-heading text-3xl font-black text-slate-900">Your workspace</h1>
          <p className="text-slate-600">Deadlines, deep work, and your saved shortlist — all in one place.</p>
        </div>
      </div>

      {!session ? (
        <div className="mt-12 rounded-3xl border border-dashed border-slate-300 bg-white p-16 text-center">
          <CalendarClock className="mx-auto h-8 w-8 text-slate-300" />
          <h2 className="mt-3 font-heading text-xl font-bold text-slate-900">Sign in to use your workspace</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
            Your planner tasks and saved opportunities sync to your account, so they follow you across devices.
          </p>
          <Link
            to="/auth"
            className="mt-6 inline-block rounded-full bg-sky-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
          >
            Sign in or create an account
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {/* Deadline reminders */}
          {upcomingDeadlines.length > 0 && (
            <section
              className={`rounded-3xl border p-6 shadow-sm lg:col-span-2 ${
                urgent.length > 0 ? 'border-amber-300 bg-gradient-to-r from-amber-50 to-white' : 'border-slate-200 bg-white'
              }`}
            >
              <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-slate-900">
                <AlarmClock className={`h-5 w-5 ${urgent.length > 0 ? 'text-amber-600' : 'text-slate-400'}`} />
                Application deadlines
                {urgent.length > 0 && (
                  <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {urgent.length} due soon
                  </span>
                )}
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {upcomingDeadlines.map((d) => {
                  const overdue = d.days < 0;
                  const soon = d.days >= 0 && d.days <= 14;
                  return (
                    <li
                      key={d.slug}
                      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                        overdue
                          ? 'border-rose-200 bg-rose-50'
                          : soon
                            ? 'border-amber-200 bg-amber-50'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div
                        className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-center font-heading text-sm font-black leading-none ${
                          overdue
                            ? 'bg-rose-500 text-white'
                            : soon
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {overdue ? (Math.abs(d.days) + 'd') : d.days === 0 ? 'NOW' : d.days + 'd'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{d.title}</p>
                        <p className={`text-xs ${overdue ? 'font-bold text-rose-600' : soon ? 'font-bold text-amber-700' : 'text-slate-500'}`}>
                          {overdue
                            ? `${Math.abs(d.days)} day${Math.abs(d.days) === 1 ? '' : 's'} past ${d.deadline}`
                            : d.days === 0
                              ? 'Deadline is today'
                              : `${d.days} day${d.days === 1 ? '' : 's'} left · ${new Date(d.deadline! + 'T00:00:00').toLocaleDateString()}`}
                        </p>
                      </div>
                      <button
                        onClick={async () => {
                          setSavedOpps((os) => os.map((o) => (o.slug === d.slug ? { ...o, deadline: null } : o)));
                          await supabase
                            .from('saved_opportunities')
                            .update({ deadline: null })
                            .eq('slug', d.slug);
                        }}
                        title="Stop tracking this deadline"
                        className="text-slate-300 transition hover:text-rose-500"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Planner */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-slate-900">Planner</h2>
            <p className="text-sm text-slate-500">Tasks sorted by what is due first.</p>

            <form className="mt-4 flex flex-wrap gap-2" onSubmit={addTask}>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add a task — e.g. email Prof. Chen"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-400 focus:bg-white"
              />
              <input
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-teal-400"
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </form>

            <ul className="mt-4 space-y-2">
              {tasks.length === 0 && (
                <li className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
                  No tasks yet. Add your first deadline above.
                </li>
              )}
              {tasks.map((t) => {
                const dl = t.due_date && !t.done ? dueLabel(t.due_date) : null;
                return (
                  <li
                    key={t.id}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition ${
                      t.done ? 'border-slate-100 bg-slate-50' : 'border-slate-200 bg-white hover:border-teal-200'
                    }`}
                  >
                    <button onClick={() => toggleTask(t)} aria-label="Toggle done">
                      {t.done ? (
                        <CheckCircle2 className="h-5 w-5 text-teal-600" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-300 hover:text-teal-500" />
                      )}
                    </button>
                    <span className={`min-w-0 flex-1 truncate text-sm ${t.done ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                      {t.title}
                    </span>
                    {dl && <span className={`shrink-0 text-xs ${dl.tone}`}>{dl.text}</span>}
                    {t.due_date && t.done && <span className="shrink-0 text-xs text-slate-400">{t.due_date}</span>}
                    <button onClick={() => deleteTask(t.id)} aria-label="Delete" className="text-slate-300 transition hover:text-rose-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Focus timer */}
          <section className="flex flex-col rounded-3xl border border-slate-200 bg-gradient-to-b from-slate-900 to-sky-950 p-6 text-white shadow-sm">
            <h2 className="font-heading text-lg font-bold">Focus timer</h2>
            <p className="text-sm text-slate-400">One block at a time. {openTasks.length} open task{openTasks.length === 1 ? '' : 's'} waiting.</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.mins}
                  onClick={() => {
                    setRunning(false);
                    setMinutes(p.mins);
                    setLeft(p.mins * 60);
                  }}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    minutes === p.mins ? 'border-white bg-white text-slate-900' : 'border-white/25 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-1 flex-col items-center justify-center py-8">
              <span className="font-heading text-7xl font-black tabular-nums sm:text-8xl">{fmt(left)}</span>
              <div className="mt-6 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-400 to-sky-400 transition-[width] duration-1000 ease-linear"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setRunning((r) => !r)}
                className="flex items-center gap-2 rounded-full bg-teal-400 px-7 py-3 text-sm font-bold text-slate-900 transition hover:bg-teal-300"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Pause' : left === 0 ? 'Done — go again' : 'Start'}
              </button>
              <button
                onClick={() => {
                  setRunning(false);
                  setLeft(minutes * 60);
                }}
                className="flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>
            <p className="mt-4 text-center text-xs text-slate-500">
              {sessions} deep session{sessions === 1 ? '' : 's'} completed today
            </p>
          </section>

          {/* Saved opportunities */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-slate-900">
              <Bookmark className="h-5 w-5 text-amber-500" /> Your saved opportunities
            </h2>
            {savedOpps.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                Nothing saved yet.{' '}
                <Link to="/opportunities" className="font-semibold text-sky-700 hover:underline">
                  Browse the opportunities hub
                </Link>{' '}
                and bookmark what interests you.
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {savedOpps.map((o) => (
                  <Link
                    key={o.slug}
                    to="/opportunities"
                    className="rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-sm font-medium text-amber-800 transition hover:bg-amber-100"
                  >
                    {o.title}
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
