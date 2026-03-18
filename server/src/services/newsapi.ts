import { config } from '../config.js';
import { runMany } from '../db/helpers.js';

interface NewsAPIArticle {
  source: { id: string | null; name: string };
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string | null;
}

// Conflict-focused queries
const CONFLICT_QUERIES = [
  'military conflict war',
  'airstrike missile attack',
  'armed forces troops deployment',
  'nuclear weapons defense',
  'NATO military alliance',
];

export async function fetchNewsAPIArticles(): Promise<void> {
  if (!config.newsapi.apiKey) {
    console.warn('[NewsAPI] No API key configured, skipping');
    return;
  }

  let totalInserted = 0;

  for (const query of CONFLICT_QUERIES) {
    try {
      const url = `${config.newsapi.baseUrl}/everything?q=${encodeURIComponent(query)}&language=en&sortBy=publishedAt&pageSize=20&apiKey=${config.newsapi.apiKey}`;

      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });

      if (!response.ok) {
        if (response.status === 429) {
          console.warn('[NewsAPI] Rate limited, stopping');
          break;
        }
        console.warn(`[NewsAPI] API returned ${response.status}`);
        continue;
      }

      const data = await response.json() as {
        status: string;
        totalResults: number;
        articles: NewsAPIArticle[];
      };

      if (data.status !== 'ok' || !data.articles) continue;

      const paramSets = data.articles
        .filter(a => a.title && a.title !== '[Removed]')
        .map(a => [
          'newsapi',
          a.title,
          a.url,
          a.publishedAt || null,
          a.urlToImage || null,
          a.source.name || null,
        ]);

      if (paramSets.length > 0) {
        runMany(
          `INSERT OR IGNORE INTO news_articles (source, title, url, published_at, image_url, country) VALUES (?, ?, ?, ?, ?, ?)`,
          paramSets,
        );
        totalInserted += paramSets.length;
      }
    } catch (err) {
      console.warn(`[NewsAPI] Query "${query}" error:`, err);
    }
  }

  console.log(`[NewsAPI] Fetched ${totalInserted} conflict news articles`);
}
