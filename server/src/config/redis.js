const IORedis = require("ioredis");

// BullMQ needs maxRetriesPerRequest: null so the worker can wait for jobs.
const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

module.exports = connection;
