require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const connectDB = require("./config/db");
const { initSocket } = require("./socket");
const { startReplyWorker } = require("./workers/replyWorker");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/business", require("./routes/business"));
app.use("/api/conversations", require("./routes/conversations"));
app.use("/api/simulator", require("./routes/simulator"));
app.use("/api/webhooks", require("./routes/webhooks"));

// If any route throws an error, send a clean message instead of crashing.
// (Express 5 catches errors from async routes automatically.)
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ message: "Something went wrong" });
});

// Socket.io needs the plain HTTP server, so we create it ourselves.
const server = http.createServer(app);
initSocket(server);

connectDB().then(() => {
  startReplyWorker(); // the background worker runs in the same process
  server.listen(process.env.PORT || 5000, () => console.log("Server running on port", process.env.PORT || 5000));
});
