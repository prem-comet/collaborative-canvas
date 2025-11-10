/**
 * Room Manager
 * Manages multiple drawing rooms and their states
 */

const DrawingState = require('./drawing-state');

class RoomManager {
    constructor() {
        // Map of roomId -> room data
        this.rooms = new Map();
        // Map of socketId -> roomId
        this.socketToRoom = new Map();
        // User colors for visual identification
        this.userColors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
            '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
            '#F8B739', '#52B788', '#E63946', '#A8DADC'
        ];
    }
    
    /**
     * Create or get a room
     * @param {string} roomId - The room identifier
     * @returns {Object} The room object
     */
    getOrCreateRoom(roomId) {
        if (!this.rooms.has(roomId)) {
            this.rooms.set(roomId, {
                id: roomId,
                users: new Map(), // socketId -> user data
                drawingState: new DrawingState(),
                createdAt: Date.now()
            });
        }
        return this.rooms.get(roomId);
    }
    
    /**
     * Add a user to a room
     * @param {string} roomId - The room identifier
     * @param {string} socketId - The socket ID
     * @param {Object} userData - User information
     * @returns {Object} The updated room and user data
     */
    addUserToRoom(roomId, socketId, userData) {
        const room = this.getOrCreateRoom(roomId);
        
        // Assign a color to the user
        const colorIndex = room.users.size % this.userColors.length;
        const userColor = this.userColors[colorIndex];
        
        const user = {
            id: socketId,
            name: userData.name || `User ${room.users.size + 1}`,
            color: userColor,
            joinedAt: Date.now(),
            cursor: { x: 0, y: 0 }
        };
        
        room.users.set(socketId, user);
        this.socketToRoom.set(socketId, roomId);
        
        return {
            room,
            user
        };
    }
    
    /**
     * Remove a user from their room
     * @param {string} socketId - The socket ID
     * @returns {Object|null} The room and user data if found
     */
    removeUser(socketId) {
        const roomId = this.socketToRoom.get(socketId);
        if (!roomId) return null;
        
        const room = this.rooms.get(roomId);
        if (!room) return null;
        
        const user = room.users.get(socketId);
        room.users.delete(socketId);
        this.socketToRoom.delete(socketId);
        
        // Clean up empty rooms after 1 hour
        if (room.users.size === 0) {
            setTimeout(() => {
                const currentRoom = this.rooms.get(roomId);
                if (currentRoom && currentRoom.users.size === 0) {
                    this.rooms.delete(roomId);
                }
            }, 3600000); // 1 hour
        }
        
        return {
            room,
            user
        };
    }
    
    /**
     * Get room by socket ID
     * @param {string} socketId - The socket ID
     * @returns {Object|null} The room object
     */
    getRoomBySocket(socketId) {
        const roomId = this.socketToRoom.get(socketId);
        return roomId ? this.rooms.get(roomId) : null;
    }
    
    /**
     * Update user cursor position
     * @param {string} socketId - The socket ID
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     */
    updateUserCursor(socketId, x, y) {
        const room = this.getRoomBySocket(socketId);
        if (!room) return;
        
        const user = room.users.get(socketId);
        if (user) {
            user.cursor = { x, y };
        }
    }
    
    /**
     * Get all users in a room
     * @param {string} roomId - The room identifier
     * @returns {Array} Array of user objects
     */
    getRoomUsers(roomId) {
        const room = this.rooms.get(roomId);
        if (!room) return [];
        
        return Array.from(room.users.values());
    }
    
    /**
     * Get room statistics
     * @returns {Object} Statistics about all rooms
     */
    getStats() {
        const stats = {
            totalRooms: this.rooms.size,
            totalUsers: this.socketToRoom.size,
            rooms: []
        };
        
        this.rooms.forEach((room, roomId) => {
            stats.rooms.push({
                id: roomId,
                userCount: room.users.size,
                operationCount: room.drawingState.getAllOperations().length
            });
        });
        
        return stats;
    }
}

module.exports = RoomManager;
