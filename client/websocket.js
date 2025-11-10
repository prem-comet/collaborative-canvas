/**
 * WebSocket Manager
 * Handles client-side WebSocket communication
 */

class WebSocketManager {
    constructor(canvasManager) {
        this.socket = null;
        this.canvasManager = canvasManager;
        this.connected = false;
        this.currentUser = null;
        this.users = [];
        this.roomId = 'default';
        
        // Throttling for cursor movement
        this.lastCursorEmit = 0;
        this.cursorThrottleMs = 50; // Emit cursor position max every 50ms
        
        // Throttling for drawing events
        this.lastDrawEmit = 0;
        this.drawThrottleMs = 16; // ~60fps
        
        // Remote user drawing paths (for real-time rendering)
        this.remotePaths = new Map(); // userId -> current path
        
        this.connect();
    }
    
    connect() {
        // Connect to Socket.io server
        this.socket = io();
        
        // Connection event handlers
        this.socket.on('connect', () => {
            console.log('✓ Connected to server');
            this.connected = true;
            this.updateConnectionStatus('connected');
            
            // Join room
            this.joinRoom();
        });
        
        this.socket.on('disconnect', () => {
            console.log('✗ Disconnected from server');
            this.connected = false;
            this.updateConnectionStatus('disconnected');
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('Connection error:', error);
            this.updateConnectionStatus('error');
        });
        
        // Room event handlers
        this.socket.on('room-joined', (data) => {
            console.log('✓ Joined room:', data);
            this.currentUser = data.user;
            this.users = data.users;
            
            // Redraw canvas with existing operations
            if (data.operations && data.operations.length > 0) {
                this.canvasManager.redrawCanvas(data.operations);
            }
            
            // Update UI
            this.updateUsersList(data.users);
            this.updateUndoRedoButtons(data.stateInfo);
        });
        
        this.socket.on('user-joined', (data) => {
            console.log('✓ User joined:', data.user.name);
            this.users = data.users;
            this.updateUsersList(data.users);
        });
        
        this.socket.on('user-left', (data) => {
            console.log('✗ User left:', data.user.name);
            this.users = data.users;
            this.updateUsersList(data.users);
            
            // Remove user's cursor
            this.removeRemoteCursor(data.user.id);
            // Remove user's drawing path
            this.remotePaths.delete(data.user.id);
        });
        
        this.socket.on('users-update', (data) => {
            this.users = data.users;
            this.updateUsersList(data.users);
        });
        
        // Drawing event handlers
        this.socket.on('remote-draw-start', (data) => {
            // Initialize remote user's path
            this.remotePaths.set(data.userId, [data.data]);
        });
        
        this.socket.on('remote-drawing', (data) => {
            // Add point to remote user's path and draw
            let path = this.remotePaths.get(data.userId) || [];
            path.push(data.data);
            this.remotePaths.set(data.userId, path);
            
            // Draw the segment in real-time
            if (path.length >= 2) {
                const from = path[path.length - 2];
                const to = path[path.length - 1];
                this.drawRemoteSegment(from, to);
            }
        });
        
        this.socket.on('remote-draw-end', (data) => {
            // Clear the temporary path for this user
            this.remotePaths.delete(data.userId);
        });
        
        // Cursor event handlers
        this.socket.on('remote-cursor', (data) => {
            this.updateRemoteCursor(data.userId, data.x, data.y);
        });
        
        // State synchronization handlers
        this.socket.on('operation-undo', (data) => {
            console.log('↶ Undo operation');
            this.canvasManager.redrawCanvas(data.operations);
            this.updateUndoRedoButtons(data.stateInfo);
        });
        
        this.socket.on('operation-redo', (data) => {
            console.log('↷ Redo operation');
            this.canvasManager.redrawCanvas(data.operations);
            this.updateUndoRedoButtons(data.stateInfo);
        });
        
        this.socket.on('canvas-cleared', (data) => {
            console.log('🗑️ Canvas cleared');
            this.canvasManager.clearCanvas();
            this.updateUndoRedoButtons(data.stateInfo);
        });
        
        this.socket.on('state-update', (data) => {
            this.updateUndoRedoButtons(data.stateInfo);
        });
    }
    
    joinRoom(roomId = 'default') {
        this.roomId = roomId;
        const userName = `User ${Math.floor(Math.random() * 1000)}`;
        
        this.socket.emit('join-room', {
            roomId: this.roomId,
            userName: userName
        });
    }
    
    // Emit drawing events (with throttling)
    emitDrawStart(data) {
        if (!this.connected) return;
        this.socket.emit('draw-start', data);
    }
    
    emitDrawing(data) {
        if (!this.connected) return;
        
        const now = Date.now();
        if (now - this.lastDrawEmit < this.drawThrottleMs) {
            return; // Throttle
        }
        
        this.lastDrawEmit = now;
        this.socket.emit('drawing', data);
    }
    
    emitDrawEnd(path) {
        if (!this.connected) return;
        this.socket.emit('draw-end', { path });
    }
    
    // Emit cursor movement (with throttling)
    emitCursorMove(x, y) {
        if (!this.connected) return;
        
        const now = Date.now();
        if (now - this.lastCursorEmit < this.cursorThrottleMs) {
            return; // Throttle
        }
        
        this.lastCursorEmit = now;
        this.socket.emit('cursor-move', { x, y });
    }
    
    // Emit undo/redo/clear
    emitUndo() {
        if (!this.connected) return;
        this.socket.emit('undo');
    }
    
    emitRedo() {
        if (!this.connected) return;
        this.socket.emit('redo');
    }
    
    emitClear() {
        if (!this.connected) return;
        this.socket.emit('clear-canvas');
    }
    
    // Draw remote user's segment in real-time
    drawRemoteSegment(from, to) {
        const ctx = this.canvasManager.ctx;
        ctx.strokeStyle = from.tool === 'eraser' ? '#FFFFFF' : from.color;
        ctx.lineWidth = from.size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
    }
    
    // UI Update methods
    updateConnectionStatus(status) {
        const statusElement = document.getElementById('status');
        if (!statusElement) return;
        
        statusElement.className = '';
        
        switch (status) {
            case 'connected':
                statusElement.textContent = 'Connected';
                statusElement.classList.add('status-connected');
                break;
            case 'disconnected':
                statusElement.textContent = 'Disconnected';
                statusElement.classList.add('status-disconnected');
                break;
            case 'connecting':
                statusElement.textContent = 'Connecting...';
                statusElement.classList.add('status-connecting');
                break;
            case 'error':
                statusElement.textContent = 'Connection Error';
                statusElement.classList.add('status-disconnected');
                break;
        }
    }
    
    updateUsersList(users) {
        const usersList = document.getElementById('users-list');
        const userCount = document.getElementById('user-count');
        
        if (!usersList || !userCount) return;
        
        userCount.textContent = users.length;
        usersList.innerHTML = '';
        
        users.forEach(user => {
            const userItem = document.createElement('div');
            userItem.className = 'user-item';
            
            const isCurrentUser = this.currentUser && user.id === this.currentUser.id;
            
            userItem.innerHTML = `
                <div class="user-color" style="background-color: ${user.color}"></div>
                <span class="user-name">${user.name}</span>
                ${isCurrentUser ? '<span class="user-you">(You)</span>' : ''}
            `;
            
            usersList.appendChild(userItem);
        });
    }
    
    updateUndoRedoButtons(stateInfo) {
        const undoBtn = document.getElementById('undo-btn');
        const redoBtn = document.getElementById('redo-btn');
        
        if (undoBtn) {
            undoBtn.disabled = !stateInfo.canUndo;
        }
        
        if (redoBtn) {
            redoBtn.disabled = !stateInfo.canRedo;
        }
    }
    
    // Remote cursor management
    updateRemoteCursor(userId, x, y) {
        // Find user info
        const user = this.users.find(u => u.id === userId);
        if (!user) return;
        
        const cursorsLayer = document.getElementById('cursors-layer');
        if (!cursorsLayer) return;
        
        // Get canvas position
        const canvas = this.canvasManager.canvas;
        const rect = canvas.getBoundingClientRect();
        
        // Calculate screen position
        const screenX = rect.left + x;
        const screenY = rect.top + y;
        
        // Get or create cursor element
        let cursorEl = document.getElementById(`cursor-${userId}`);
        
        if (!cursorEl) {
            cursorEl = document.createElement('div');
            cursorEl.id = `cursor-${userId}`;
            cursorEl.className = 'remote-cursor';
            cursorEl.style.backgroundColor = user.color;
            
            const label = document.createElement('div');
            label.className = 'cursor-label';
            label.textContent = user.name;
            cursorEl.appendChild(label);
            
            cursorsLayer.appendChild(cursorEl);
        }
        
        // Update position
        cursorEl.style.left = `${screenX}px`;
        cursorEl.style.top = `${screenY}px`;
        
        // Auto-hide cursor after 3 seconds of inactivity
        clearTimeout(cursorEl._hideTimer);
        cursorEl.style.opacity = '1';
        cursorEl._hideTimer = setTimeout(() => {
            cursorEl.style.opacity = '0';
        }, 3000);
    }
    
    removeRemoteCursor(userId) {
        const cursorEl = document.getElementById(`cursor-${userId}`);
        if (cursorEl) {
            cursorEl.remove();
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WebSocketManager;
}
