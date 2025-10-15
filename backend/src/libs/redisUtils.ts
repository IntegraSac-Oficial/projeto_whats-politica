import redisClient from "./redisClient";

export async function scanKeys(
  pattern: string,
  count = 100
): Promise<string[]> {
  let cursor = "0";
  const keys: string[] = [];
  do {
    const [newCursor, batch] = await redisClient.scan(
      cursor,
      "MATCH",
      pattern,
      "COUNT",
      count
    );
    if (batch.length) keys.push(...batch);
    cursor = newCursor;
  } while (cursor !== "0");
  return keys;
}

export async function scanAndDel(
  pattern: string,
  count = 100
): Promise<number> {
  let cursor = "0";
  let totalDeleted = 0;
  do {
    const [newCursor, batch] = await redisClient.scan(
      cursor,
      "MATCH",
      pattern,
      "COUNT",
      count
    );
    if (batch.length) {
      totalDeleted += await redisClient.del(...batch);
    }
    cursor = newCursor;
  } while (cursor !== "0");
  return totalDeleted;
}
