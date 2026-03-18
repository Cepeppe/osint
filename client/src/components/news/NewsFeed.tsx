import { useMemo } from 'react';
import { useStore } from '../../store';
import { ExternalLink, MapPin, Clock } from 'lucide-react';

const SOURCE_COLORS: Record<string, string> = {
  gdelt: 'bg-blue-900/50 text-blue-300',
  reliefweb: 'bg-green-900/50 text-green-300',
  'rss:BBC World': 'bg-red-900/50 text-red-300',
  'rss:Al Jazeera': 'bg-amber-900/50 text-amber-300',
  'rss:Defense News': 'bg-cyan-900/50 text-cyan-300',
  'rss:The War Zone': 'bg-violet-900/50 text-violet-300',
};

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '';

  // GDELT uses yyyyMMddTHHmmssZ format
  let d: Date;
  if (/^\d{14}$/.test(dateStr)) {
    // Format: 20260317123456
    d = new Date(
      `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}T${dateStr.slice(8, 10)}:${dateStr.slice(10, 12)}:${dateStr.slice(12, 14)}Z`
    );
  } else if (/^\d{8}T\d{6}Z$/.test(dateStr)) {
    d = new Date(
      `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}T${dateStr.slice(9, 11)}:${dateStr.slice(11, 13)}:${dateStr.slice(13, 15)}Z`
    );
  } else {
    d = new Date(dateStr);
  }

  if (isNaN(d.getTime())) return dateStr.slice(0, 10);

  const now = Date.now();
  const diff = now - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 0) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const CONFLICT_KEYWORDS = /war|attack|strike|military|missile|bomb|shell|drone|troops|battle|conflict|combat|casualties|killed|airstrike|invasion|offensive|weapon|armed|soldier|tank|artillery|explosion|terror|insurgent|rebel|militia|nuclear|sanction|nato|pentagon|defense|defence|ceasefire|siege|sniper|raid|ambush|mortar|rocket|torpedo|submarine|fighter jet|warship|convoy|checkpoint|hostage|prisoner|coup|martial law|blockade|proxy|escalat|retaliat|deploy|frontline|airspace|no.fly|shoot.?down|intercept/i;

function isConflictRelated(article: { title: string; summary?: string; source: string; tags?: string }): boolean {
  // Defense/military-focused sources are always relevant
  if (article.source === 'rss:Defense News' || article.source === 'rss:The War Zone' || article.source === 'gdelt') {
    return true;
  }
  const text = `${article.title} ${article.summary || ''} ${article.tags || ''}`;
  return CONFLICT_KEYWORDS.test(text);
}

export function NewsFeed() {
  const { news, setMapView, searchQuery } = useStore();

  // Deduplicate, filter to conflict-related, and apply search query
  const dedupedNews = useMemo(() => {
    const seen = new Set<string>();
    const q = searchQuery.toLowerCase().trim();
    return news.filter(article => {
      const key = article.title.toLowerCase().trim().slice(0, 80);
      if (seen.has(key)) return false;
      seen.add(key);
      if (!isConflictRelated(article)) return false;
      if (q && !(
        article.title.toLowerCase().includes(q) ||
        article.summary?.toLowerCase().includes(q) ||
        article.country?.toLowerCase().includes(q) ||
        article.source?.toLowerCase().includes(q)
      )) return false;
      return true;
    });
  }, [news, searchQuery]);

  if (dedupedNews.length === 0) {
    return (
      <div className="p-4 text-sm text-osint-muted">
        Loading news feed... Articles will appear once GDELT and RSS feeds are fetched.
      </div>
    );
  }

  return (
    <div className="divide-y divide-osint-border/50">
      {dedupedNews.map((article) => {
        const timestamp = formatDate(article.published_at);

        return (
          <div
            key={article.id}
            className="p-3 hover:bg-osint-bg/50 transition-colors"
          >
            <div className="flex items-start gap-2">
              {article.image_url && (
                <img
                  src={article.image_url}
                  alt=""
                  className="w-16 h-12 object-cover rounded flex-shrink-0 bg-osint-bg"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                  <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                    SOURCE_COLORS[article.source] || 'bg-gray-800 text-gray-300'
                  }`}>
                    {article.source.replace('rss:', '')}
                  </span>
                  {timestamp && (
                    <span className="text-[10px] text-osint-muted flex items-center gap-0.5">
                      <Clock size={8} />
                      {timestamp}
                    </span>
                  )}
                </div>

                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-osint-text hover:text-osint-accent line-clamp-2 block"
                >
                  {article.title}
                  <ExternalLink size={10} className="inline ml-1 opacity-50" />
                </a>

                {article.summary && (
                  <p className="text-[10px] text-osint-muted mt-1 line-clamp-2">{article.summary}</p>
                )}

                <div className="flex items-center gap-2 mt-1">
                  {article.country && (
                    <span className="text-[10px] text-osint-muted">{article.country}</span>
                  )}
                  {article.latitude && article.longitude && (
                    <button
                      onClick={() => setMapView([article.latitude!, article.longitude!], 6)}
                      className="text-[10px] text-osint-accent hover:underline flex items-center gap-0.5"
                    >
                      <MapPin size={10} />
                      View on map
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
