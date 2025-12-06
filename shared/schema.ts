import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, index, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").unique(),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  totalAirtime: integer("total_airtime").notNull().default(0),
  totalSpent: integer("total_spent").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  bids: many(bids),
  timeSlots: many(timeSlots),
}));

export const bids = pgTable("bids", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  amount: integer("amount").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  status: text("status").notNull().default("pending"),
});

export const bidsRelations = relations(bids, ({ one }) => ({
  user: one(users, {
    fields: [bids.userId],
    references: [users.id],
  }),
}));

export const timeSlots = pgTable("time_slots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  startTime: timestamp("start_time"),
  endTime: timestamp("end_time"),
  duration: integer("duration").notNull().default(120),
  bidAmount: integer("bid_amount").notNull(),
  status: text("status").notNull().default("queued"),
  isLocked: boolean("is_locked").notNull().default(false),
  position: integer("position").notNull().default(0),
});

export const timeSlotsRelations = relations(timeSlots, ({ one }) => ({
  user: one(users, {
    fields: [timeSlots.userId],
    references: [users.id],
  }),
}));

export const kingContent = pgTable("king_content", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  timeSlotId: varchar("time_slot_id").notNull().references(() => timeSlots.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  contentType: text("content_type").notNull(),
  title: text("title"),
  description: text("description"),
  imageUrl: text("image_url"),
  linkUrl: text("link_url"),
  linkText: text("link_text"),
});

export const kingContentRelations = relations(kingContent, ({ one }) => ({
  timeSlot: one(timeSlots, {
    fields: [kingContent.timeSlotId],
    references: [timeSlots.id],
  }),
  user: one(users, {
    fields: [kingContent.userId],
    references: [users.id],
  }),
}));

export const streamSessions = pgTable("stream_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  timeSlotId: varchar("time_slot_id").notNull().references(() => timeSlots.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  status: text("status").notNull().default("inactive"),
  streamType: text("stream_type").notNull().default("webcam"),
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
});

export const streamSessionsRelations = relations(streamSessions, ({ one }) => ({
  timeSlot: one(timeSlots, {
    fields: [streamSessions.timeSlotId],
    references: [timeSlots.id],
  }),
  user: one(users, {
    fields: [streamSessions.userId],
    references: [users.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, updatedAt: true });
export const insertBidSchema = createInsertSchema(bids).omit({ id: true, createdAt: true });
export const insertTimeSlotSchema = createInsertSchema(timeSlots).omit({ id: true });
export const insertKingContentSchema = createInsertSchema(kingContent).omit({ id: true });
export const insertStreamSessionSchema = createInsertSchema(streamSessions).omit({ id: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type UpsertUser = {
  id: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  profileImageUrl?: string | null;
};

export type InsertBid = z.infer<typeof insertBidSchema>;
export type Bid = typeof bids.$inferSelect;

export type InsertTimeSlot = z.infer<typeof insertTimeSlotSchema>;
export type TimeSlot = typeof timeSlots.$inferSelect;

export type InsertKingContent = z.infer<typeof insertKingContentSchema>;
export type KingContent = typeof kingContent.$inferSelect;

export type InsertStreamSession = z.infer<typeof insertStreamSessionSchema>;
export type StreamSession = typeof streamSessions.$inferSelect;

export type TimeSlotWithUser = TimeSlot & { user: User };
export type BidWithUser = Bid & { user: User };
