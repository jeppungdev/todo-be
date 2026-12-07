import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { and, asc, desc, eq } from "drizzle-orm";
import { JWTPayload } from "hono/utils/jwt/types";
import {
  createTodoSchema,
  listTodosQuery,
  todosTable,
  updateTodoSchema,
} from "../models/todo";
import { zValidator } from "@hono/zod-validator";
import { handleErrorValidator } from "../utils/error-response";
import authMiddleware from "../middlewares/auth-middleware";
import { db } from "../lib/db";

const todosHandler = new Hono();
todosHandler.use(authMiddleware);

todosHandler.get(
  "/",
  zValidator("query", listTodosQuery, handleErrorValidator),
  async (c) => {
    const { sub: userId } = c.get("jwtPayload") as JWTPayload;
    const { sort, page, page_size } = c.req.valid("query");
    const data = await db
      .select()
      .from(todosTable)
      .where(eq(todosTable.userId, userId as string))
      .orderBy(
        sort === "asc" ? asc(todosTable.createdAt) : desc(todosTable.createdAt),
      )
      .limit(page_size)
      .offset((page - 1) * page_size);
    return c.json({
      data,
      message: "success",
      pagination: {
        page: Number(page),
        page_size: Number(page_size),
        total_data: await db.$count(
          todosTable,
          eq(todosTable.userId, userId as string),
        ),
      },
    });
  },
);

todosHandler.post(
  "/",
  zValidator("json", createTodoSchema, handleErrorValidator),
  async (c) => {
    const { sub: userId } = c.get("jwtPayload") as JWTPayload;
    const payload = c.req.valid("json");
    const [data] = await db
      .insert(todosTable)
      .values({
        title: payload.title,
        userId: userId as string,
      })
      .returning();
    return c.json({ data, message: "success" }, { status: 201 });
  },
);

todosHandler.get("/:id", async (c) => {
  const { sub: userId } = c.get("jwtPayload") as JWTPayload;
  const id = c.req.param("id");
  const [data] = await db
    .select()
    .from(todosTable)
    .where(and(eq(todosTable.id, id), eq(todosTable.userId, userId as string)));
  if (!data) throw new HTTPException(404, { message: "todo not found" });
  return c.json({
    data,
    message: "success",
  });
});

todosHandler.patch(
  "/:id",
  zValidator("json", updateTodoSchema, handleErrorValidator),
  async (c) => {
    const { sub: userId } = c.get("jwtPayload") as JWTPayload;
    const id = c.req.param("id");
    const payload = c.req.valid("json");
    const [updated] = await db
      .update(todosTable)
      .set({
        title: payload.title,
      })
      .where(
        and(eq(todosTable.id, id), eq(todosTable.userId, userId as string)),
      )
      .returning();
    if (!updated) throw new HTTPException(404, { message: "todo not found" });
    return c.json({
      data: updated,
      message: "success",
    });
  },
);

todosHandler.delete("/:id", async (c) => {
  const { sub: userId } = c.get("jwtPayload") as JWTPayload;
  const id = c.req.param("id");
  const [data] = await db
    .delete(todosTable)
    .where(and(eq(todosTable.id, id), eq(todosTable.userId, userId as string)))
    .returning();
  if (!data) throw new HTTPException(404, { message: "todo not found" });
  return c.json({
    data,
    message: "success",
  });
});

export default todosHandler;
