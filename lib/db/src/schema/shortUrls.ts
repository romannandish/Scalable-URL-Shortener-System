import { pgTable, text, serial, integer, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const shortUrlsTable = pgTable(
  "short_urls",
  {
    id: serial("id").primaryKey(),
    originalUrl: text("original_url").notNull(),
    shortCode: text("short_code").notNull().unique(),
    clicks: integer("clicks").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("short_urls_short_code_idx").on(table.shortCode),
    index("short_urls_clicks_idx").on(table.clicks),
  ]
);

export const insertShortUrlSchema = createInsertSchema(shortUrlsTable).omit({
  id: true,
  clicks: true,
  createdAt: true,
});
export type InsertShortUrl = z.infer<typeof insertShortUrlSchema>;
export type ShortUrl = typeof shortUrlsTable.$inferSelect;
