import { Router } from 'express';
import { queryAll } from '../db/helpers.js';

export const newsRouter = Router();

newsRouter.get('/', (req, res) => {
  const source = req.query.source as string;
  const country = req.query.country as string;
  const q = req.query.q as string;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const offset = parseInt(req.query.offset as string) || 0;

  let query = 'SELECT * FROM news_articles WHERE 1=1';
  const params: unknown[] = [];

  if (source) {
    query += ' AND source = ?';
    params.push(source);
  }
  if (country) {
    query += ' AND country LIKE ?';
    params.push(`%${country}%`);
  }
  if (q) {
    query += ' AND title LIKE ?';
    params.push(`%${q}%`);
  }

  query += ' ORDER BY COALESCE(published_at, ingested_at) DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const articles = queryAll(query, params);
  res.json({ articles, count: articles.length });
});
