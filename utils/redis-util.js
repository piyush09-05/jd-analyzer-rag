import { createClient } from "redis";
import dotenv from "dotenv";

dotenv.config();

const client = createClient({ url: process.env.REDIS_URL });

client.on("error", (err) => console.error("Redis error:", err));

await client.connect();
console.log("Redis connected");

const TTL = 60 * 60 * 24; 

export const getCache = async (key) => {
  const data = await client.get(key);
  return data ? JSON.parse(data) : null;
};

export const setCache = async (key, value) => {
  await client.set(key, JSON.stringify(value), { EX: TTL });
};

export const deleteCache = async (key) => {
  await client.del(key);
};