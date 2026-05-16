import { pgTable, timestamp, uuid, text, uniqueIndex } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm/relations";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  name: text("name").notNull().unique(),
});

export const feeds = pgTable("feeds", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  name: text("name").notNull(),
  url: text("url").notNull().unique(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  lastFetchedAt: timestamp("last_fetched_at"),
});
export type Feed = typeof feeds.$inferSelect;
export type User = typeof users.$inferSelect;

export const usersRelations = relations(users, ({ many }) => ({
  feeds: many(feeds)
}));
export const feedsRelations = relations(feeds, ({ one }) => ({
  user: one(users, {
    fields: [feeds.userId],
    references: [users.id]
  })
})); 
export const feedFollows = pgTable("feed_follows", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  feedId: uuid("feed_id").notNull().references(() => feeds.id, { onDelete: "cascade" }),
}, (t) => [uniqueIndex("user_feed_unique").on(t.userId, t.feedId)]);

export const feedFollowsRelations = relations(feedFollows, ({ one }) => ({
  user: one(users, { fields: [feedFollows.userId], references: [users.id] }),
  feed: one(feeds, { fields: [feedFollows.feedId], references: [feeds.id] }),
}));

export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
  title: text("title").notNull(),
  url: text("url").notNull().unique(),
  description: text("description"),
  publishedAt: timestamp("published_at"),
  feedId: uuid("feed_id").notNull().references(() => feeds.id, { onDelete: "cascade" }),
});