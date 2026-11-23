const { Queue } = require("bullmq");
const connection = require("../config/redis");

// A queue of "please generate an AI reply for this conversation" jobs.
const replyQueue = new Queue("ai-replies", {
  connection,
  defaultJobOptions: {
    attempts: 3, // if Gemini or Telegram fails, try up to 3 times
    backoff: { type: "exponential", delay: 2000 }, // wait 2s, then 4s, between tries
    removeOnComplete: true, // don't keep finished jobs in Redis
  },
});

module.exports = replyQueue;
