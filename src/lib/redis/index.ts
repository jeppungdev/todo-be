import { RedisClient } from "bun";

const redisClient = new RedisClient(Bun.env.REDIS_URL);

export default redisClient;
