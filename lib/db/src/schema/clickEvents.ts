import { pgTable, text, serial, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const clickEventsTable = pgTable(
  "click_events",
  {
    id: serial("id").primaryKey(),
    shortCode: text("short_code").notNull(),
    clickedAt: timestamp("clicked_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    referer: text("referer"),
  },
  (table) => [
    index("click_events_short_code_idx").on(table.shortCode),
    index("click_events_clicked_at_idx").on(table.clickedAt),
  ]
);

export const insertClickEventSchema = createInsertSchema(clickEventsTable).omit({
  id: true,
  clickedAt: true,
});
export type InsertClickEvent = z.infer<typeof insertClickEventSchema>;
export type ClickEvent = typeof clickEventsTable.$inferSelect;
