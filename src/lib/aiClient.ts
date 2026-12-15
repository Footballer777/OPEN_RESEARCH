// Calls the ai-chat edge function (real model when the OPENAI_API_KEY secret is set).
// Returns { reply } on success, or { fallback: true } when no key is configured
// so the caller can use its local guidance engine instead.

import { supabase } from '@/lib/supabase';

export type ChatTurn = { role: 'user' | 'assistant'; content: string };

export async function askAI(
  messages: ChatTurn[],
  level: string,
): Promise<{ reply?: string; sources?: { title: string; url: string; snippet: string; origin: string; meta?: string }[]; fallback: boolean }> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token ?? import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ messages, level }),
    });
    if (!res.ok) return { fallback: true };
    const data = await res.json();
    if (data?.reply && typeof data.reply === 'string') {
      return { reply: data.reply, sources: Array.isArray(data.sources) ? data.sources : undefined, fallback: false };
    }
    return { fallback: true };
  } catch {
    return { fallback: true };
  }
}
