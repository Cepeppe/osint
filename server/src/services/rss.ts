import Parser from 'rss-parser';
import { config } from '../config.js';
import { runMany } from '../db/helpers.js';

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'OSINT-Dashboard/1.0',
  },
});

export async function fetchRSSFeeds(): Promise<void> {
  for (const feed of config.rss.feeds) {
    try {
      const parsed = await parser.parseURL(feed.url);

      const paramSets = (parsed.items || [])
        .filter(item => item.title && item.link)
        .map(item => [
          `rss:${feed.name}`,
          item.title!,
          item.link!,
          item.isoDate || item.pubDate || null,
          item.contentSnippet?.slice(0, 500) || null,
          item.enclosure?.url || null,
        ]);

      runMany(
        `INSERT OR IGNORE INTO news_articles (source, title, url, published_at, summary, image_url) VALUES (?, ?, ?, ?, ?, ?)`,
        paramSets,
      );

      console.log(`[RSS] Fetched ${parsed.items?.length || 0} items from ${feed.name}`);
    } catch (error) {
      console.error(`[RSS] Error fetching ${feed.name}:`, error);
    }
  }
}
