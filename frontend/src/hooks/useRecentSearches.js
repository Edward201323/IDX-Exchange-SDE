import { useState } from 'react';

export const RECENT_SEARCHES_KEY = 'idx-exchange:natural-searches:v1';
const MAX_RECENT = 5;

function readRecentSearches() {
  try {
    const data = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]');
    if (!Array.isArray(data)) return [];
    return data.filter(item => typeof item === 'string' && item.trim()).slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

// The visitor's last few plain-language searches, newest first, kept in this browser.
export default function useRecentSearches() {
  const [recent, setRecent] = useState(readRecentSearches);
  function remember(text) {
    const next = [text, ...recent.filter(item => item !== text)].slice(0, MAX_RECENT);
    setRecent(next);
    try { localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)); } catch { /* session-only history is fine */ }
  }
  return [recent, remember];
}
