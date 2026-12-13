const KEY = 'open_ai_tokens';
const LIMIT = 100_000; // characters of AI text per day

type Usage = { date: string; used: number };

function today(): string {
  return new Date().toDateString();
}

export function getTokenUsage(): { used: number; limit: number } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const u: Usage = JSON.parse(raw);
      if (u.date === today()) return { used: u.used, limit: LIMIT };
    }
  } catch {
    // fall through to reset
  }
  return { used: 0, limit: LIMIT };
}

export function spendTokens(chars: number): { used: number; limit: number } {
  const u = getTokenUsage();
  const next = { date: today(), used: Math.min(u.used + Math.ceil(chars / 4), LIMIT) };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage full or unavailable; meter simply won't persist
  }
  return { used: next.used, limit: LIMIT };
}

export function tokensLeft(): number {
  const u = getTokenUsage();
  return Math.max(u.limit - u.used, 0);
}
