import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, shortUrlsTable, clickEventsTable } from "@workspace/db";
import { cacheGet, cacheSet } from "../lib/cache";
import { logger } from "../lib/logger";

const router: IRouter = Router();

/**
 * GET /r/:shortCode
 * High-performance redirect endpoint.
 * - Checks in-memory cache first (sub-millisecond)
 * - Falls back to DB with a lean query
 * - Records click event asynchronously (fire-and-forget) to avoid
 *   adding latency to the redirect path
 * - Target: <150ms redirect latency
 */
router.get("/:shortCode", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.shortCode)
    ? req.params.shortCode[0]
    : req.params.shortCode;

  if (!raw) {
    res.status(400).json({ error: "Missing short code" });
    return;
  }

  const shortCode = raw.trim();

  // Fast path: serve from cache
  const cached = cacheGet(shortCode);
  if (cached) {
    recordClick(shortCode, req).catch((err) =>
      logger.error({ err, shortCode }, "Failed to record click (cached)")
    );
    res.redirect(302, cached);
    return;
  }

  // Slow path: lean DB query
  const [row] = await db
    .select({ originalUrl: shortUrlsTable.originalUrl })
    .from(shortUrlsTable)
    .where(eq(shortUrlsTable.shortCode, shortCode))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Short URL not found" });
    return;
  }

  // Warm cache for subsequent requests
  cacheSet(shortCode, row.originalUrl);

  // Fire-and-forget analytics recording — does not block the redirect
  recordClick(shortCode, req).catch((err) =>
    logger.error({ err, shortCode }, "Failed to record click")
  );

  res.redirect(302, row.originalUrl);
});

async function recordClick(
  shortCode: string,
  req: import("express").Request
): Promise<void> {
  const ipAddress =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ??
    req.socket.remoteAddress ??
    null;
  const userAgent = req.headers["user-agent"] ?? null;
  const referer = req.headers["referer"] ?? null;

  await Promise.all([
    db.insert(clickEventsTable).values({
      shortCode,
      ipAddress,
      userAgent,
      referer,
    }),
    db
      .update(shortUrlsTable)
      .set({ clicks: sql`${shortUrlsTable.clicks} + 1` })
      .where(eq(shortUrlsTable.shortCode, shortCode)),
  ]);
}

export default router;
