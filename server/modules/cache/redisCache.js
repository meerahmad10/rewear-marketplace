// Redis Caching Module with Graceful In-Memory TTL Fallback
// Supports Upstash Serverless Redis (rediss://) & local Redis (redis://)

const memoryStore = new Map();
let redisClient = null;
let redisConnected = false;
let initAttempted = false;

function cleanupExpiredMemoryKeys() {
  const now = Date.now();
  for (const [key, entry] of memoryStore.entries()) {
    if (entry.expiresAt <= now) {
      memoryStore.delete(key);
    }
  }
}

export async function initRedis() {
  if (initAttempted) return redisClient;
  initAttempted = true;

  if (process.env.NODE_ENV === "test" && process.env.FORCE_REDIS_IN_TEST !== "true") {
    return null;
  }

  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl) {
    return null;
  }

  try {
    const { default: Redis } = await import("ioredis");
    const useTls = redisUrl.startsWith("rediss://");

    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      connectTimeout: 3500,
      enableReadyCheck: true,
      lazyConnect: true,
      ...(useTls ? { tls: { rejectUnauthorized: false } } : {}),
      retryStrategy(times) {
        if (times > 3) {
          return null; // Fall back to memory cache cleanly after 3 retries
        }
        return Math.min(times * 300, 1500);
      }
    });

    redisClient.on("ready", () => {
      redisConnected = true;
      if (process.env.NODE_ENV !== "test") {
        console.log("[Cache] Connected to Redis successfully.");
      }
    });

    redisClient.on("error", (err) => {
      redisConnected = false;
      if (process.env.NODE_ENV !== "test") {
        console.warn(`[Cache] Redis unavailable (${err.message}). Using in-memory TTL cache fallback.`);
      }
    });

    redisClient.on("end", () => {
      redisConnected = false;
    });

    await redisClient.connect();
    return redisClient;
  } catch (err) {
    redisConnected = false;
    redisClient = null;
    if (process.env.NODE_ENV !== "test") {
      console.warn(`[Cache] Redis initialization skipped (${err.message}). Using in-memory TTL fallback.`);
    }
    return null;
  }
}

export async function cacheGet(key) {
  if (!initAttempted && process.env.REDIS_URL) {
    await initRedis();
  }

  if (redisClient && redisConnected) {
    try {
      const raw = await redisClient.get(key);
      if (raw !== null) {
        return { value: JSON.parse(raw), provider: "redis" };
      }
      return null;
    } catch {
      // Fall through to memory store
    }
  }

  cleanupExpiredMemoryKeys();
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return { value: entry.value, provider: "memory-fallback" };
}

export async function cacheSet(key, value, ttlSeconds = 120) {
  if (!initAttempted && process.env.REDIS_URL) {
    await initRedis();
  }

  if (redisClient && redisConnected) {
    try {
      await redisClient.set(key, JSON.stringify(value), "EX", ttlSeconds);
    } catch {
      // Also write to memory fallback on transient error
    }
  }

  memoryStore.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000
  });
}

export async function cacheDel(key) {
  memoryStore.delete(key);
  if (redisClient && redisConnected) {
    try {
      await redisClient.del(key);
    } catch {
      // Ignore transient Redis error
    }
  }
}

export async function cacheInvalidatePrefix(prefix) {
  for (const key of memoryStore.keys()) {
    if (key.startsWith(prefix)) {
      memoryStore.delete(key);
    }
  }

  if (redisClient && redisConnected) {
    try {
      let cursor = "0";
      do {
        const [nextCursor, keys] = await redisClient.scan(cursor, "MATCH", `${prefix}*`, "COUNT", 100);
        cursor = nextCursor;
        if (keys.length > 0) {
          await redisClient.del(...keys);
        }
      } while (cursor !== "0");
    } catch {
      // Ignore transient Redis scan error
    }
  }
}

export async function cacheFlushAll() {
  memoryStore.clear();
  if (redisClient && redisConnected) {
    try {
      await redisClient.flushdb();
    } catch {
      // Ignore error
    }
  }
}

export function getCacheHealth() {
  return {
    provider: redisConnected ? "redis" : "memory-fallback",
    redisConfigured: Boolean(process.env.REDIS_URL),
    redisConnected,
    cachedKeysInMemory: memoryStore.size
  };
}

export async function closeCache() {
  memoryStore.clear();
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    } finally {
      redisClient = null;
      redisConnected = false;
      initAttempted = false;
    }
  }
}
