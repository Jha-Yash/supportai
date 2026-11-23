const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const Business = require("../models/Business");

let io;

function initSocket(httpServer) {
  io = new Server(httpServer, { cors: { origin: process.env.CLIENT_URL } });

  // Only logged-in owners can connect: the frontend sends its JWT here.
  io.use(async (socket, next) => {
    try {
      const { id } = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      const business = await Business.findOne({ owner: id });
      socket.businessId = business._id.toString();
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  // Each business gets its own "room", so owners only receive their own messages.
  io.on("connection", (socket) => {
    socket.join(socket.businessId);
  });
}

// Send a live event to everyone viewing this business's dashboard.
function emitToBusiness(businessId, event, data) {
  io.to(businessId.toString()).emit(event, data);
}

module.exports = { initSocket, emitToBusiness };
