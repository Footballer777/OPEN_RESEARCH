import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';
import { timeAgo, accentOf } from '@/lib/utils';
import { Link } from '@/components/Link';
import {
  ArrowBigUp, MessageCircle, Send, Users, Feather, Image as ImageIcon, Flame, Clock, TrendingUp, Bookmark, MoreHorizontal, BadgeCheck, Mailbox, X,
} from 'lucide-react';

type Post = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  tag: string;
  created_at: string;
  profiles?: { username: string; display_name: string; accent: string; avatar_url: string | null };
  vote_count?: number;
  comment_count?: number;
  my_vote?: boolean;
  post_votes?: { user_id: string }[];
  comments?: { count: number }[];
};

type Comment = {
  id: string;
  post_id: string;
  user_id: string;
  body: string;
  created_at: string;
  profiles?: { username: string; display_name: string; accent: string; avatar_url: string | null };
};

type DirectMessage = {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  read: boolean;
  created_at: string;
};

type Conversation = {
  userId: string;
  username: string;
  displayName: string;
  accent: string;
  avatarUrl: string | null;
  lastBody: string;
  lastAt: string;
  unread: number;
};

const TAGS = ['Question', 'Feedback wanted', 'Showcase', 'Resource', 'Opportunity'];
const TAG_STYLES: Record<string, string> = {
  Question: 'bg-sky-100 text-sky-800',
  'Feedback wanted': 'bg-amber-100 text-amber-800',
  Showcase: 'bg-emerald-100 text-emerald-800',
  Resource: 'bg-teal-100 text-teal-800',
  Opportunity: 'bg-rose-100 text-rose-800',
};
const SORTS = [
  { key: 'hot', label: 'Hot', icon: Flame },
  { key: 'new', label: 'New', icon: Clock },
  { key: 'top', label: 'Top', icon: TrendingUp },
];

export function CommunityPage() {
  const { session, profile } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [sort, setSort] = useState('hot');
  const [tagFilter, setTagFilter] = useState('');
  const [composing, setComposing] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newTag, setNewTag] = useState('Question');
  const [openComments, setOpenComments] = useState<Set<string>>(new Set());
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [tab, setTab] = useState<'feed' | 'messages'>('feed');
  const [dms, setDms] = useState<DirectMessage[]>([]);
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [dmDraft, setDmDraft] = useState('');
  const [dmLoading, setDmLoading] = useState(false);
  const [dmTarget, setDmTarget] = useState<{ userId: string; username: string } | null>(null);
  const [dmBody, setDmBody] = useState('');
  const [dmProfiles, setDmProfiles] = useState<Record<string, { username: string; display_name: string; accent: string; avatar_url: string | null }>>({});

  useEffect(() => {
    load();
  }, [session]);

  async function load() {
    setLoading(true);
    let query = supabase
      .from('posts')
      .select('*, profiles!posts_user_id_fkey(username, display_name, accent, avatar_url), post_votes(user_id), comments(count)');
    if (sort === 'new') query = query.order('created_at', { ascending: false }).limit(50);
    else query = query.order('created_at', { ascending: false }).limit(100);
    const { data } = await query;
    type RawPost = Post & { post_votes?: { user_id: string }[]; comments?: { count: number }[] };
    let list: Post[] = ((data ?? []) as unknown as RawPost[]).map((p) => ({
      ...p,
      vote_count: p.post_votes?.length ?? 0,
      my_vote: session ? (p.post_votes?.some((v) => v.user_id === session.user.id) ?? false) : false,
      comment_count: p.comments?.[0]?.count ?? 0,
    }));
    // Keep author avatar data with each post for rendering
    list = list.map((p) => ({ ...p }));
    if (sort === 'hot') {
      list.sort((a, b) => score(b) - score(a));
    } else if (sort === 'top') {
      list.sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0));
    }
    setPosts(list);
    if (list.length) {
      const { data: cData } = await supabase
        .from('comments')
        .select('*, profiles!comments_user_id_fkey(username, display_name, accent, avatar_url)')
        .in('post_id', list.slice(0, 50).map((p) => p.id))
        .order('created_at', { ascending: true });
      setComments((cData ?? []) as never);
    } else {
      setComments([]);
    }
    setLoading(false);
  }

  function score(p: Post) {
    const hours = Math.max((Date.now() - new Date(p.created_at).getTime()) / 3.6e6, 1);
    return ((p.vote_count ?? 0) + (p.comment_count ?? 0)) / Math.pow(hours + 2, 1.4);
  }

  async function toggleVote(post: Post) {
    if (!session) return;
    const voted = post.my_vote;
    setPosts((ps) =>
      ps.map((p) =>
        p.id === post.id
          ? { ...p, my_vote: !voted, vote_count: (p.vote_count ?? 0) + (voted ? -1 : 1) }
          : p,
      ),
    );
    if (voted) {
      await supabase.from('post_votes').delete().eq('post_id', post.id).eq('user_id', session.user.id);
    } else {
      await supabase.from('post_votes').insert({ post_id: post.id });
    }
  }

  async function submitPost() {
    if (!session || !newTitle.trim() || !newBody.trim()) return;
    setPosting(true);
    const { data, error } = await supabase
      .from('posts')
      .insert({ title: newTitle.trim(), body: newBody.trim(), tag: newTag })
      .select('*, profiles!posts_user_id_fkey(username, display_name, accent, avatar_url)');
    if (!error && data) {
      const p = data[0] as unknown as Post;
      setPosts((ps) => [{ ...p, vote_count: 0, my_vote: false, comment_count: 0 }, ...ps]);
      setNewTitle('');
      setNewBody('');
      setComposing(false);
    }
    setPosting(false);
  }

  async function submitComment(postId: string) {
    if (!session) return;
    const body = (commentDrafts[postId] ?? '').trim();
    if (!body) return;
    const { data, error } = await supabase
      .from('comments')
      .insert({ post_id: postId, body })
      .select('*, profiles!comments_user_id_fkey(username, display_name, accent, avatar_url)');
    if (!error && data) {
      const c = data[0] as unknown as Comment;
      setComments((cs) => [...cs, c]);
      setPosts((ps) => ps.map((p) => (p.id === postId ? { ...p, comment_count: (p.comment_count ?? 0) + 1 } : p)));
      setCommentDrafts((d) => ({ ...d, [postId]: '' }));
    }
  }

  const visible = tagFilter ? posts.filter((p) => p.tag === tagFilter) : posts;
  const commentsFor = (postId: string) => comments.filter((c) => c.post_id === postId);

  async function loadDms() {
    if (!session) return;
    setDmLoading(true);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .or(`sender_id.eq.${session.user.id},recipient_id.eq.${session.user.id}`)
      .order('created_at', { ascending: true });
    const rows = (data ?? []) as never as DirectMessage[];
    setDms(rows);
    const otherIds = [...new Set(rows.map((m) => (m.sender_id === session.user.id ? m.recipient_id : m.sender_id)))];
    if (otherIds.length) {
      const { data: people } = await supabase
        .from('profiles')
        .select('id, username, display_name, accent, avatar_url')
        .in('id', otherIds);
      const map: typeof dmProfiles = {};
      for (const p of (people ?? []) as never as { id: string; username: string; display_name: string; accent: string; avatar_url: string | null }[]) {
        map[p.id] = { username: p.username, display_name: p.display_name, accent: p.accent, avatar_url: p.avatar_url };
      }
      setDmProfiles(map);
    } else {
      setDmProfiles({});
    }
    setDmLoading(false);
  }

  useEffect(() => {
    if (tab === 'messages') loadDms();
  }, [tab, session]);

  async function sendDm() {
    if (!session || !activeThread || !dmDraft.trim()) return;
    const body = dmDraft.trim();
    const { data, error } = await supabase
      .from('messages')
      .insert({ recipient_id: activeThread, body })
      .select();
    if (!error && data) {
      setDms((ds) => [...ds, ...(data as never)]);
      setDmDraft('');
    }
  }

  async function markThreadRead(userId: string) {
    if (!session) return;
    await supabase
      .from('messages')
      .update({ read: true })
      .eq('sender_id', userId)
      .eq('recipient_id', session.user.id)
      .eq('read', false);
  }

  function openThread(userId: string) {
    setActiveThread(userId);
    markThreadRead(userId);
  }

  function openDmComposer(userId: string, username: string) {
    setDmTarget({ userId, username });
    setDmBody('');
  }

  async function sendNewDm() {
    if (!session || !dmTarget || !dmBody.trim()) return;
    const body = dmBody.trim();
    const { data, error } = await supabase
      .from('messages')
      .insert({ recipient_id: dmTarget.userId, body })
      .select();
    if (!error && data) {
      setDms((ds) => [...ds, ...(data as never)]);
      setDmBody('');
      setDmTarget(null);
      setTab('messages');
      setActiveThread(dmTarget.userId);
    }
  }

  function conversations(): Conversation[] {
    if (!session) return [];
    const byUser = new Map<string, DirectMessage[]>();
    for (const m of dms) {
      const other = m.sender_id === session.user.id ? m.recipient_id : m.sender_id;
      const arr = byUser.get(other) ?? [];
      arr.push(m);
      byUser.set(other, arr);
    }
    return [...byUser.entries()]
      .map(([userId, msgs]) => {
        const last = msgs[msgs.length - 1];
        const p = dmProfiles[userId];
        return {
          userId,
          username: p?.username ?? 'user',
          displayName: p?.display_name ?? userId.slice(0, 8),
          accent: p?.accent ?? 'blue',
          avatarUrl: p?.avatar_url ?? null,
          lastBody: last.body,
          lastAt: last.created_at,
          unread: msgs.filter((m) => m.sender_id === userId && !m.read).length,
        };
      })
      .sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
  }

  const unreadTotal = dms.filter((m) => session && m.recipient_id === session.user.id && !m.read).length;
  const threadMsgs = activeThread ? dms.filter((m) => m.sender_id === activeThread || m.recipient_id === activeThread) : [];
  const threadPeer = activeThread ? dmProfiles[activeThread] : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-sky-700 via-sky-600 to-teal-500 p-8 sm:p-10">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <h1 className="font-heading text-3xl font-black text-white sm:text-4xl">Community</h1>
        <p className="mt-2 max-w-lg text-sky-100">
          Ask questions, get feedback on drafts, share what you built. Upvote what helps; the best rises.
        </p>
        {!session && (
          <Link
            to="/auth?mode=signup"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-sky-800 shadow transition hover:scale-[1.02]"
          >
            Join the community
          </Link>
        )}
      </div>

      {/* Tab switcher */}
      {session && (
        <div className="mt-8 flex gap-1 rounded-full bg-slate-100 p-1 sm:w-fit">
          <button
            onClick={() => setTab('feed')}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
              tab === 'feed' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Feather className="h-4 w-4" /> Feed
          </button>
          <button
            onClick={() => setTab('messages')}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
              tab === 'messages' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Mailbox className="h-4 w-4" /> Messages
            {unreadTotal > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white">
                {unreadTotal}
              </span>
            )}
          </button>
        </div>
      )}

      {tab === 'messages' && session ? (
        /* Messages view */
        <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h2 className="text-sm font-bold text-slate-900">Conversations</h2>
            </div>
            <div className="max-h-[560px] overflow-y-auto p-2">
              {dmLoading ? (
                <p className="p-4 text-sm text-slate-400">Loading…</p>
              ) : conversations().length === 0 ? (
                <p className="p-4 text-sm text-slate-500">
                  No conversations yet. Tap “Message” on someone’s post to start one.
                </p>
              ) : (
                conversations().map((c) => (
                  <button
                    key={c.userId}
                    onClick={() => openThread(c.userId)}
                    className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${
                      activeThread === c.userId ? 'bg-sky-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <Avatar name={c.displayName} accent={c.accent} src={c.avatarUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900">@{c.username}</span>
                        {c.unread > 0 && (
                          <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white">
                            {c.unread}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500">
                        {c.lastBody} · {timeAgo(c.lastAt)}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="flex min-h-[400px] flex-col rounded-3xl border border-slate-200 bg-white shadow-sm">
            {activeThread && threadPeer ? (
              <>
                <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5">
                  <Avatar name={threadPeer.display_name} accent={threadPeer.accent} src={threadPeer.avatar_url} size="sm" />
                  <span className="text-sm font-bold text-slate-900">@{threadPeer.username}</span>
                  <button onClick={() => setActiveThread(null)} className="ml-auto text-slate-400 hover:text-slate-700">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto p-5 lg:max-h-[440px]">
                  {threadMsgs.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                        m.sender_id === session.user.id
                          ? 'ml-auto rounded-br-sm bg-sky-600 text-white'
                          : 'rounded-bl-sm bg-slate-100 text-slate-800'
                      }`}
                    >
                      {m.body}
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 border-t border-slate-100 p-3">
                  <input
                    value={dmDraft}
                    onChange={(e) => setDmDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendDm()}
                    placeholder={`Message @${threadPeer.username}…`}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                  <button
                    onClick={sendDm}
                    disabled={!dmDraft.trim()}
                    className="grid h-10 w-10 place-items-center rounded-xl bg-sky-900 text-white transition hover:bg-sky-800 disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="grid flex-1 place-items-center p-10 text-center">
                <div>
                  <Mailbox className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm text-slate-500">Pick a conversation, or message someone from their post.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_280px]">
        <div>
          {/* Composer */}
          {session ? (
            composing ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <Avatar name={profile?.display_name || profile?.username || '?'} accent={profile?.accent} />
                  <span className="text-sm font-semibold text-slate-700">
                    Posting as @{profile?.username ?? 'you'}
                  </span>
                </div>
                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Title — make it specific"
                  className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium outline-none focus:border-sky-400 focus:bg-white"
                />
                <textarea
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="What do you want to ask, share, or get feedback on?"
                  className="mt-2 min-h-[110px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed outline-none focus:border-sky-400 focus:bg-white"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <select
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                  >
                    {TAGS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <button onClick={() => setComposing(false)} className="rounded-xl px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">
                      Cancel
                    </button>
                    <button
                      onClick={submitPost}
                      disabled={posting || !newTitle.trim() || !newBody.trim()}
                      className="flex items-center gap-2 rounded-xl bg-sky-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" /> {posting ? 'Posting…' : 'Post'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setComposing(true)}
                className="flex w-full items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-sky-300 hover:shadow"
              >
                <Avatar name={profile?.display_name || profile?.username || '?'} accent={profile?.accent} />
                <span className="flex-1 text-sm text-slate-400">Share a question, a draft, or a win…</span>
                <Feather className="h-5 w-5 text-sky-600" />
              </button>
            )
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 p-6 text-center">
              <Users className="mx-auto h-6 w-6 text-slate-400" />
              <p className="mt-2 text-sm text-slate-600">Sign in to post, vote, and reply.</p>
              <Link to="/auth" className="mt-3 inline-block rounded-full bg-sky-900 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800">
                Sign in
              </Link>
            </div>
          )}

          {/* Sort + tags */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 rounded-full bg-slate-100 p-1">
              {SORTS.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setSort(key)}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    sort === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setTagFilter('')}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  !tagFilter ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All
              </button>
              {TAGS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTagFilter(tagFilter === t ? '' : t)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    tagFilter === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Feed */}
          {loading ? (
            <div className="mt-4 space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-3xl bg-slate-100" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="mt-4 rounded-3xl border border-dashed border-slate-300 p-16 text-center text-slate-500">
              No posts here yet. Be the first.
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {visible.map((p) => {
                const author = p.profiles;
                const open = openComments.has(p.id);
                return (
                  <article key={p.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
                    <div className="flex">
                      {/* Vote rail */}
                      <div className="flex w-12 shrink-0 flex-col items-center gap-0.5 bg-slate-50 py-4">
                        <button
                          onClick={() => toggleVote(p)}
                          disabled={!session}
                          className={`grid h-8 w-8 place-items-center rounded-lg transition ${
                            p.my_vote ? 'bg-sky-600 text-white' : 'text-slate-400 hover:bg-sky-100 hover:text-sky-600'
                          } ${!session ? 'cursor-not-allowed opacity-50' : ''}`}
                          title={session ? 'Upvote' : 'Sign in to vote'}
                        >
                          <ArrowBigUp className="h-5 w-5" />
                        </button>
                        <span className={`text-xs font-bold ${p.my_vote ? 'text-sky-600' : 'text-slate-600'}`}>
                          {p.vote_count ?? 0}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 p-5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Avatar name={author?.display_name || author?.username || '?'} accent={author?.accent} src={author?.avatar_url} size="sm" />
                          <span className="font-semibold text-slate-700">
                            @{author?.username ?? 'researcher'}
                          </span>
                          <BadgeCheck className="h-3.5 w-3.5 text-sky-500" />
                          <span>· {timeAgo(p.created_at)}</span>
                          <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${TAG_STYLES[p.tag] ?? 'bg-slate-100'}`}>
                            {p.tag}
                          </span>
                        </div>
                        <h3 className="mt-2.5 font-heading text-lg font-bold leading-snug text-slate-900">{p.title}</h3>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{p.body}</p>

                        <div className="mt-4 flex items-center gap-2">
                          <button
                            onClick={() =>
                              setOpenComments((s) => {
                                const next = new Set(s);
                                next.has(p.id) ? next.delete(p.id) : next.add(p.id);
                                return next;
                              })
                            }
                            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                              open ? 'bg-sky-100 text-sky-800' : 'text-slate-500 hover:bg-slate-100'
                            }`}
                          >
                            <MessageCircle className="h-4 w-4" /> {p.comment_count ?? 0} comments
                          </button>
                          <button className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100">
                            <Bookmark className="h-4 w-4" /> Save
                          </button>
                          {p.user_id !== session?.user?.id && (
                            <button
                              onClick={() => openDmComposer(p.user_id, author?.username ?? 'user')}
                              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-sky-50 hover:text-sky-700"
                            >
                              <Mailbox className="h-4 w-4" /> Message
                            </button>
                          )}
                          {p.user_id === session?.user?.id && (
                            <button
                              onClick={async () => {
                                setPosts((ps) => ps.filter((x) => x.id !== p.id));
                                await supabase.from('posts').delete().eq('id', p.id);
                              }}
                              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>

                        {open && (
                          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                            {session && (
                              <div className="flex items-center gap-2">
                                <input
                                  value={commentDrafts[p.id] ?? ''}
                                  onChange={(e) => setCommentDrafts((d) => ({ ...d, [p.id]: e.target.value }))}
                                  onKeyDown={(e) => e.key === 'Enter' && submitComment(p.id)}
                                  placeholder="Add a thoughtful reply…"
                                  className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                                />
                                <button
                                  onClick={() => submitComment(p.id)}
                                  className="grid h-9 w-9 place-items-center rounded-full bg-sky-900 text-white transition hover:bg-sky-800"
                                >
                                  <Send className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                            {commentsFor(p.id).map((c) => (
                              <div key={c.id} className="flex gap-2.5">
                                <Avatar name={c.profiles?.display_name || c.profiles?.username || '?'} accent={c.profiles?.accent} src={c.profiles?.avatar_url} size="sm" />
                                <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-slate-50 px-3.5 py-2.5">
                                  <p className="text-xs text-slate-500">
                                    <span className="font-semibold text-slate-700">@{c.profiles?.username ?? 'researcher'}</span>{' '}
                                    · {timeAgo(c.created_at)}
                                  </p>
                                  <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-700">{c.body}</p>
                                </div>
                              </div>
                            ))}
                            {commentsFor(p.id).length === 0 && (
                              <p className="text-xs text-slate-400">No replies yet.</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ImageIcon className="h-4 w-4 text-sky-600" /> Community guidelines
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li>1. Be specific. "What is CRISPR?" beats "help me".</li>
              <li>2. Cite what you claim. Link the paper or say it is your opinion.</li>
              <li>3. Feedback should be honest and kind. Weak praise wastes everyone's time.</li>
              <li>4. Never share passwords or personal details in posts or replies.</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-sky-50 to-teal-50 p-5">
            <h3 className="text-sm font-bold text-slate-900">Good first posts</h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li>• Ask for feedback on one paragraph, not a whole paper</li>
              <li>• Share a competition result and how you prepared</li>
              <li>• Post a resource that actually helped you, and why</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <MoreHorizontal className="mx-auto h-5 w-5 text-slate-300" />
            <p className="mt-2 text-xs text-slate-500">
              More community features — profiles and follows — are on the way.
            </p>
          </div>
        </aside>
      </div>
      )}

      {/* DM composer modal */}
      {dmTarget && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4"
          onClick={() => setDmTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-slate-900">Message @{dmTarget.username}</h3>
              <button onClick={() => setDmTarget(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <textarea
              value={dmBody}
              onChange={(e) => setDmBody(e.target.value)}
              placeholder="Say hi — ask about their method, swap drafts, plan a collab…"
              className="mt-4 min-h-[120px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed outline-none focus:border-sky-400 focus:bg-white"
              autoFocus
            />
            <button
              onClick={sendNewDm}
              disabled={!dmBody.trim()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-900 py-3 text-sm font-bold text-white transition hover:bg-sky-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" /> Send message
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
