import { Context } from "hono";
import { env } from "hono/adapter";
import { HTTPException } from "hono/http-exception";
import { sign } from "hono/jwt";
import { sha256 } from "hono/utils/crypto";
import redisClient from "../lib/redis";
import { setSignedCookie } from "hono/cookie";

const ACCESS_TTL = 60 * 15;
const REFRESH_TTL = 60 * 60;

const issueToken = async (
  c: Context,
  data: { id: string; username: string },
) => {
  const { JWT_SECRET, COOKIE_SECRET } = env(c);
  if (!JWT_SECRET || !COOKIE_SECRET) {
    throw new HTTPException(500, { message: "Internal Server Error" });
  }

  // Access Token
  const now = Math.floor(Date.now() / 1000);
  const token = await sign(
    {
      sub: data.id,
      username: data.username,
      iat: now,
      exp: now + ACCESS_TTL, // exp in 15m
    },
    JWT_SECRET,
  );

  // Refresh token
  const refreshToken = Buffer.from(
    crypto.getRandomValues(new Uint8Array(32)),
  ).toString("base64url");
  const hash = await sha256(refreshToken);
  await redisClient.set(
    `refresh:${hash}`,
    JSON.stringify(data),
    "EX",
    REFRESH_TTL, // exp in 1h
  );

  await setSignedCookie(c, "access_token", token, COOKIE_SECRET as string, {
    path: "/",
    secure: true,
    httpOnly: true,
    maxAge: ACCESS_TTL,
    sameSite: "Lax",
  });

  await setSignedCookie(
    c,
    "refresh_token",
    refreshToken,
    COOKIE_SECRET as string,
    {
      path: "/",
      secure: true,
      httpOnly: true,
      maxAge: REFRESH_TTL,
      sameSite: "Lax",
    },
  );
};

export default issueToken;
