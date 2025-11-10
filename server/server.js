/**
 * WebSocket Server
 * Handles real-time communication for collaborative drawing
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const RoomManager = require('./rooms');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 3000;
const roomManager = new RoomManager();

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../client')));

// Default room (users connect to 'default' room if no room specified)
const DEFAULT_ROOM = 'default';

// Socket.io connection handler
io.on('connection', (socket) => {
    console.log(`✓ User connected: ${socket.id}`);
    
    // Join room (default or specified)
    socket.on('join-room', (data) => {
        const roomId = data?.roomId || DEFAULT_ROOM;
        const userName = data?.userName || `User ${Math.floor(Math.random() * 1000)}`;
        
        // Add user to room
        const { room, user } = roomManager.addUserToRoom(roomId, socket.id, { name: userName });
        
        // Join socket.io room
        socket.join(roomId);
        
        console.log(`✓ ${user.name} joined room: ${roomId}`);
        
        // Send current room state to the new user
        socket.emit('room-joined', {
            success: true,
            user: user,
            users: Array.from(room.users.values()),
            operations: room.drawingState.getActiveOperations(),
            stateInfo: room.drawingState.getStateInfo()
        });
        
        // Notify other users in the room
        socket.to(roomId).emit('user-joined', {
            user: user,
            users: Array.from(room.users.values())
        });
        
        // Send updated user list to all users
        io.to(roomId).emit('users-update', {
            users: Array.from(room.users.values())
        });
    });
    
    // Handle drawing start
    socket.on('draw-start', (data) => {
        const room = roomManager.getRoomBySocket(socket.id);
        if (!room) return;
        
        // Broadcast to other users in the room
        socket.to(room.id).emit('remote-draw-start', {
            userId: socket.id,
            data: data
        });
    });
    
    // Handle drawing (throttled from client)
    socket.on('drawing', (data) => {
        const room = roomManager.getRoomBySocket(socket.id);
        if (!room) return;
        
        // Broadcast to other users in the room
        socket.to(room.id).emit('remote-drawing', {
            userId: socket.id,
            data: data
        });
    });
    
    // Handle drawing end - this is where we save to history
    socket.on('draw-end', (data) => {
        const room = roomManager.getRoomBySocket(socket.id);
        if (!room) return;
        
        // Add operation to room's drawing state
        const operation = room.drawingState.addOperation({
            type: 'draw',
            userId: socket.id,
            path: data.path
        });
        
        // Broadcast to other users
        socket.to(room.id).emit('remote-draw-end', {
            userId: socket.id,
            data: data
        });
        
        // Send state update to all users
        io.to(room.id).emit('state-update', {
            stateInfo: room.drawingState.getStateInfo()
        });
    });
    
    // Handle cursor movement
    socket.on('cursor-move', (data) => {
        const room = roomManager.getRoomBySocket(socket.id);
        if (!room) return;
        
        // Update user cursor position
        roomManager.updateUserCursor(socket.id, data.x, data.y);
        
        // Broadcast to other users (with throttling handled by client)
        socket.to(room.id).emit('remote-cursor', {
            userId: socket.id,
            x: data.x,
            y: data.y
        });
    });
    
    // Handle undo
    socket.on('undo', () => {
        const room = roomManager.getRoomBySocket(socket.id);
        if (!room) return;
        
        const result = room.drawingState.undo();
        
        if (result) {
            // Broadcast undo to all users in the room
            io.to(room.id).emit('operation-undo', {
                userId: socket.id,
                operations: room.drawingState.getActiveOperations(),
                stateInfo: room.drawingState.getStateInfo()
            });
        }
    });
    
    // Handle redo
    socket.on('redo', () => {
        const room = roomManager.getRoomBySocket(socket.id);
        if (!room) return;
        
        const result = room.drawingState.redo();
        
        if (result) {
            // Broadcast redo to all users in the room
            io.to(room.id).emit('operation-redo', {
                userId: socket.id,
                operations: room.drawingState.getActiveOperations(),
                stateInfo: room.drawingState.getStateInfo()
            });
        }
    });
    
    // Handle clear canvas
    socket.on('clear-canvas', () => {
        const room = roomManager.getRoomBySocket(socket.id);
        if (!room) return;
        
        // Clear drawing state
        room.drawingState.clear();
        
        // Broadcast clear to all users
        io.to(room.id).emit('canvas-cleared', {
            userId: socket.id,
            stateInfo: room.drawingState.getStateInfo()
        });
    });
    
    // Handle disconnect
    socket.on('disconnect', () => {
        console.log(`✗ User disconnected: ${socket.id}`);
        
        const result = roomManager.removeUser(socket.id);
        
        if (result) {
            const { room, user } = result;
            
            // Notify other users
            socket.to(room.id).emit('user-left', {
                user: user,
                users: Array.from(room.users.values())
            });
            
            // Send updated user list
            io.to(room.id).emit('users-update', {
                users: Array.from(room.users.values())
            });
            
            console.log(`✗ ${user.name} left room: ${room.id}`);
        }
    });
    
    // Error handling
    socket.on('error', (error) => {
        console.error('Socket error:', error);
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        stats: roomManager.getStats()
    });
});

// Start server
server.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════╗
║   🎨 Collaborative Canvas Server          ║
║                                            ║
║   Server running on port ${PORT}             ║
║   http://localhost:${PORT}                   ║
║                                            ║
║   Ready for connections!                  ║
╚════════════════════════════════════════════╝
    `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, closing server...');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});
