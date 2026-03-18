import { config } from '../config.js';
import { runMany } from '../db/helpers.js';

interface ReliefWebReport {
  id: number;
  fields: {
    title: string;
    url_alias?: string;
    date?: { original: string };
    body?: string;
    source?: Array<{ name: string }>;
    country?: Array<{ name: string; iso3: string; location?: { lat: number; lon: number } }>;
    theme?: Array<{ name: string }>;
    primary_country?: { name: string; iso3: string; location?: { lat: number; lon: number } };
  };
}

export async function fetchReliefWebReports(): Promise<void> {
  try {
    const url = `${config.reliefweb.baseUrl}/reports?appname=osint-dashboard&limit=50&preset=latest&fields[include][]=title&fields[include][]=url_alias&fields[include][]=date&fields[include][]=source&fields[include][]=country&fields[include][]=primary_country&fields[include][]=body&fields[include][]=theme`;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(15000),
      headers: { 'Accept': 'application/json' },
    });

    if (!response.ok) {
      console.warn(`[ReliefWeb] API returned ${response.status}`);
      return;
    }

    const data = await response.json() as { data: ReliefWebReport[] };

    const paramSets = (data.data || []).map(report => {
      const f = report.fields;
      const country = f.primary_country || f.country?.[0];
      return [
        'reliefweb',
        f.title,
        `https://reliefweb.int${f.url_alias || '/node/' + report.id}`,
        f.date?.original || null,
        f.body?.slice(0, 500) || null,
        country?.location?.lat || null,
        country?.location?.lon || null,
        country?.name || null,
        JSON.stringify(f.theme?.map(t => t.name) || []),
      ];
    });

    runMany(
      `INSERT OR IGNORE INTO news_articles (source, title, url, published_at, summary, latitude, longitude, country, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      paramSets,
    );

    console.log(`[ReliefWeb] Fetched ${data.data?.length || 0} reports`);
  } catch (error) {
    console.error('[ReliefWeb] Fetch error:', error);
  }
}
