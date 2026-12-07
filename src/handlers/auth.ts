import { zValidator } from "@hono/zod-validator";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { env } from "hono/adapter";
import { deleteCookie, getSignedCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import { sha256 } from "hono/utils/crypto";
import redisClient from "../lib/redis";
import { loginSchema, registerSchema, usersTable } from "../models/user";
import { handleErrorValidator } from "../utils/error-response";
import issueToken from "../utils/issue-token";
import { db } from "../lib/db";

const authHandler = new Hono();

authHandler.post(
  "/register",
  zValidator("json", registerSchema, handleErrorValidator),
  async (c) => {
    const payload = c.req.valid("json");
    await db.insert(usersTable).values({
      username: payload.username.toLowerCase(),
      password: await Bun.password.hash(payload.password),
    });
    return c.json({ message: "user created" }, { status: 201 });
  },
);

authHandler.post(
  "/login",
  zValidator("json", loginSchema, handleErrorValidator),
  async (c) => {
    const payload = c.req.valid("json");
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.username, payload.username.toLowerCase()));

    if (!user) {
      throw new HTTPException(401, {
        message: "username or password incorrect",
      });
    }

    if (!(await Bun.password.verify(payload.password, user.password))) {
      throw new HTTPException(401, {
        message: "username or password incorrect",
      });
    }

    await issueToken(c, { id: user.id, username: user.username });

    return c.json({
      message: "success",
    });
  },
);

authHandler.post("/refresh", async (c) => {
  const { refresh_token } = await getSignedCookie(
    c,
    env(c).COOKIE_SECRET as string,
  );
  if (!refresh_token) throw new HTTPException(401, { message: "unauthorized" });

  const hash = await sha256(refresh_token);
  const data = await redisClient.getdel(`refresh:${hash}`);

  if (!data) {
    throw new HTTPException(401, { message: "unauthorized" });
  }

  const sessionUser = JSON.parse(data) as { id: string; username: string };

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, sessionUser.id));

  if (!user) {
    deleteCookie(c, "access_token", { path: "/" });
    deleteCookie(c, "refresh_token", { path: "/" });
    throw new HTTPException(401, { message: "unauthorized" });
  }

  await issueToken(c, { id: user.id, username: user.username });

  return c.json({
    message: "success",
  });
});

authHandler.post("/logout", async (c) => {
  const { refresh_token } = await getSignedCookie(
    c,
    env(c).COOKIE_SECRET as string,
  );
  if (refresh_token) {
    const hash = await sha256(refresh_token);
    await redisClient.del(`refresh:${hash}`);
  }
  deleteCookie(c, "access_token", { path: "/" });
  deleteCookie(c, "refresh_token", { path: "/" });
  return c.json({ message: "success" });
});

export default authHandler;
