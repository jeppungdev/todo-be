import { RedisClient } from "bun";

const redis = new RedisClient(process.env.REDIS_URL!);

await redis.set("hello", "world", "EX", 60);
console.log(await redis.get("hello")); // → world
await redis.del("hello");
console.log(await redis.get("hello")); // -> null

redis.close();
