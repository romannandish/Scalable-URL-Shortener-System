import { Router, type IRouter } from "express";
import { eq, desc, sql, gt } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db, shortUrlsTable, clickEventsTable } from "@workspace/db";
import {
  CreateShortUrlBody,
  DeleteUrlParams,
  GetAnalyticsParams,
  ListUrlsResponse,
  ListUrlsResponseItem,
} from "@workspace/api-zod";
import { cacheSet, cacheDelete } from "../lib/cache";

const router: IRouter = Router();

/**
 * POST /api/shorten
 * Create a new shortened URL. Uses nanoid for short code generation
 * and caches the result immediately for fast redirects.
 */
router.post("/shorten", async (req, res): Promise<void> => {
  const parsed = CreateShortUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { originalUrl, customCode } = parsed.data;

  // Validate the URL format
  try {
    new URL(originalUrl);
  } catch {
    res.status(400).json({ error: "Invalid URL format" });
    return;
  }

  // Determine the short code
  let shortCode = customCode ?? nanoid(7);

  // Ensure uniqueness for custom codes
  if (customCode) {
    const existing = await db
      .select({ id: shortUrlsTable.id })
      .from(shortUrlsTable)
      .where(eq(shortUrlsTable.shortCode, customCode))
      .limit(1);

    if (existing.length > 0) {
      res.status(400).json({ error: "Custom code already taken" });
      return;
    }
  } else {
    // Regenerate if collision (extremely rare with nanoid)
    let attempts = 0;
    while (attempts < 5) {
      const existing = await db
        .select({ id: shortUrlsTable.id })
        .from(shortUrlsTable)
        .where(eq(shortUrlsTable.shortCode, shortCode))
        .limit(1);
      if (existing.length === 0) break;
      shortCode = nanoid(7);
      attempts++;
    }
  }

  const [row] = await db
    .insert(shortUrlsTable)
    .values({ originalUrl, shortCode })
    .returning();

  // Warm the cache immediately
  cacheSet(shortCode, originalUrl);

  res.status(201).json(ListUrlsResponseItem.parse({ ...row, createdAt: row.createdAt.toISOString() }));
});

/**
 * GET /api/urls
 * List all shortened URLs, ordered by most recent.
 */
router.get("/urls", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(shortUrlsTable)
    .orderBy(desc(shortUrlsTable.createdAt))
    .limit(200);

  res.json(ListUrlsResponse.parse(rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))));
});

/**
 * DELETE /api/urls/:shortCode
 * Delete a shortened URL and evict it from the cache.
 */
router.delete("/urls/:shortCode", async (req, res): Promise<void> => {
  const params = DeleteUrlParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(shortUrlsTable)
    .where(eq(shortUrlsTable.shortCode, params.data.shortCode))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Short URL not found" });
    return;
  }

  cacheDelete(params.data.shortCode);
  res.sendStatus(204);
});

/**
 * GET /api/analytics/:shortCode
 * Return detailed analytics for a short URL including click history
 * and daily aggregations.
 */
router.get("/analytics/:shortCode", async (req, res): Promise<void> => {
  const params = GetAnalyticsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { shortCode } = params.data;

  const [urlRow] = await db
    .select()
    .from(shortUrlsTable)
    .where(eq(shortUrlsTable.shortCode, shortCode))
    .limit(1);

  if (!urlRow) {
    res.status(404).json({ error: "Short URL not found" });
    return;
  }

  // Fetch recent 50 click events (use .limit() to avoid huge payloads)
  const recentClicks = await db
    .select()
    .from(clickEventsTable)
    .where(eq(clickEventsTable.shortCode, shortCode))
    .orderBy(desc(clickEventsTable.clickedAt))
    .limit(50);

  // Aggregate clicks by day (last 30 days)
  const clicksByDay = await db
    .select({
      date: sql<string>`to_char(DATE_TRUNC('day', ${clickEventsTable.clickedAt}), 'YYYY-MM-DD')`,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(clickEventsTable)
    .where(
      sql`${clickEventsTable.shortCode} = ${shortCode} AND ${clickEventsTable.clickedAt} > NOW() - INTERVAL '30 days'`
    )
    .groupBy(sql`DATE_TRUNC('day', ${clickEventsTable.clickedAt})`)
    .orderBy(sql`DATE_TRUNC('day', ${clickEventsTable.clickedAt})`);

  res.json({
    shortCode: urlRow.shortCode,
    originalUrl: urlRow.originalUrl,
    totalClicks: urlRow.clicks,
    createdAt: urlRow.createdAt.toISOString(),
    recentClicks: recentClicks.map((c) => ({
      id: c.id,
      shortCode: c.shortCode,
      clickedAt: c.clickedAt.toISOString(),
      ipAddress: c.ipAddress ?? null,
      userAgent: c.userAgent ?? null,
      referer: c.referer ?? null,
    })),
    clicksByDay,
  });
});

/**
 * GET /api/stats
 * Aggregate system-wide stats: total URLs, total clicks, top URLs,
 * and click counts for the last 24h and 7 days.
 */
router.get("/stats", async (_req, res): Promise<void> => {
  const [totals] = await db
    .select({
      totalUrls: sql<number>`COUNT(*)::int`,
      totalClicks: sql<number>`COALESCE(SUM(${shortUrlsTable.clicks}), 0)::int`,
    })
    .from(shortUrlsTable);

  const topUrls = await db
    .select()
    .from(shortUrlsTable)
    .orderBy(desc(shortUrlsTable.clicks))
    .limit(5);

  const [last24h] = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(clickEventsTable)
    .where(gt(clickEventsTable.clickedAt, sql`NOW() - INTERVAL '24 hours'`));

  const [last7d] = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(clickEventsTable)
    .where(gt(clickEventsTable.clickedAt, sql`NOW() - INTERVAL '7 days'`));

  res.json({
    totalUrls: totals?.totalUrls ?? 0,
    totalClicks: totals?.totalClicks ?? 0,
    topUrls: topUrls.map((u) => ({
      id: u.id,
      originalUrl: u.originalUrl,
      shortCode: u.shortCode,
      clicks: u.clicks,
      createdAt: u.createdAt.toISOString(),
    })),
    clicksLast24h: last24h?.count ?? 0,
    clicksLast7d: last7d?.count ?? 0,
  });
});

export default router;
