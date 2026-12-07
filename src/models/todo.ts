import { index, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { usersTable } from "./user";
import z from "zod";

export const todosTable = pgTable(
  "todos",
  {
    id: uuid()
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    userId: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    title: varchar({ length: 255 }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("todos_user_id_idx").on(t.userId, t.createdAt)],
);

export const createTodoSchema = z.object({
  title: z.string().trim().min(1).max(255),
});

export const updateTodoSchema = z.object({
  title: z.string().trim().min(1).max(255),
});

export const listTodosQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(5),
  sort: z.enum(["asc", "desc"]).default("desc"),
});

export type Todo = typeof todosTable.$inferSelect;
