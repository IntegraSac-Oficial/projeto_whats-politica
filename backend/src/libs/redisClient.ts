import Redis from "ioredis";
import { REDIS_URI_CONNECTION } from "../config/redis";

const redisClient = new Redis(REDIS_URI_CONNECTION || "redis://localhost:6379");

export default redisClient;
