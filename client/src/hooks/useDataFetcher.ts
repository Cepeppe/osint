import { useEffect } from 'react';
import { useStore } from '../store';
import type { ConflictZone, NewsArticle, MilitaryBase } from '../types';

export function useDataFetcher() {
  const { setConflictZones, setNews, setMilitaryBases } = useStore();

  useEffect(() => {
    // Fetch conflict zones
    async function fetchConflicts() {
      try {
        const res = await fetch('/api/v1/conflicts/zones');
        const data = await res.json();
        setConflictZones(data.zones as ConflictZone[]);
      } catch (err) {
        console.error('[Fetch] Conflict zones error:', err);
      }
    }

    // Fetch news
    async function fetchNews() {
      try {
        const res = await fetch('/api/v1/news?limit=100');
        const data = await res.json();
        setNews(data.articles as NewsArticle[]);
      } catch (err) {
        console.error('[Fetch] News error:', err);
      }
    }

    // Fetch military bases
    async function fetchBases() {
      try {
        const res = await fetch('/api/v1/bases');
        const data = await res.json();
        setMilitaryBases(data.bases as MilitaryBase[]);
      } catch (err) {
        console.error('[Fetch] Military bases error:', err);
      }
    }

    fetchConflicts();
    fetchNews();
    fetchBases();

    // Refresh periodically
    const conflictInterval = setInterval(fetchConflicts, 5 * 60 * 1000);
    const newsInterval = setInterval(fetchNews, 2 * 60 * 1000);

    return () => {
      clearInterval(conflictInterval);
      clearInterval(newsInterval);
    };
  }, [setConflictZones, setNews, setMilitaryBases]);
}
