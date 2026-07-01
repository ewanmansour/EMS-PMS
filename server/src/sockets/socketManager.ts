import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { TokenPayload } from '../utils/jwt';

let io: Server;
const userSockets = new Map<string, string[]>(); // Maps userId -> Array of socket.id

export const initSocket = (server: HttpServer): Server => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Socket Auth Middleware
  io.use((socket: Socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers['authorization'];
      if (!token) {
        return next(new Error('Authentication error: Token not provided'));
      }

      const cleanToken = token.startsWith('Bearer ') ? token.split(' ')[1] : token;
      const secret = process.env.JWT_SECRET || 'ems-access-token-jwt-secret-key-39281-xyz';
      const decoded = jwt.verify(cleanToken, secret) as TokenPayload;
      
      socket.data.user = decoded;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as TokenPayload;
    const userId = user.userId;

    console.log(`[SOCKET CONNECTED] User ID: ${userId}, Socket ID: ${socket.id}`);

    // Track active connection
    const currentSockets = userSockets.get(userId) || [];
    currentSockets.push(socket.id);
    userSockets.set(userId, currentSockets);

    // Join user-specific room
    socket.join(userId);

    socket.on('disconnect', () => {
      console.log(`[SOCKET DISCONNECTED] Socket ID: ${socket.id}`);
      const active = userSockets.get(userId) || [];
      const updated = active.filter((id) => id !== socket.id);
      if (updated.length === 0) {
        userSockets.delete(userId);
      } else {
        userSockets.set(userId, updated);
      }
    });
  });

  return io;
};

// Send real-time message to a specific user
export const sendToUser = (userId: string, event: string, data: any) => {
  if (io) {
    io.to(userId).emit(event, data);
  }
};

// Broadcast message to everyone
export const broadcast = (event: string, data: any) => {
  if (io) {
    io.emit(event, data);
  }
};
