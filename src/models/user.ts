import { pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import z from "zod";

export const usersTable = pgTable("users", {
  id: uuid()
    .primaryKey()
    .$defaultFn(() => Bun.randomUUIDv7()),
  username: varchar({ length: 16 }).notNull().unique(),
  password: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const registerSchema = z.object({
  username: z.string().trim().min(3).max(16),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export type User = typeof usersTable.$inferInsert;
