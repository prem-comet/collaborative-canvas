# Architecture Documentation

## 🏗️ System Architecture Overview

This document provides detailed technical information about the collaborative canvas implementation, including design decisions, data flow, and performance optimizations.

## 📐 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Side                          │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   main.js    │  │  canvas.js   │  │ websocket.js │     │
│  │              │  │              │  │              │     │
│  │  UI Control  │──│  Drawing     │──│  Network     │     │
│  │  & Events    │  │  Engine      │  │  Manager     │     │
│  └──────────────┘  └──────────────┘  └──────┬───────┘     │
│                                              │              │
└──────────────────────────────────────────────┼──────────────┘
                                               │
                                    WebSocket (Socket.io)
                                               │
┌──────────────────────────────────────────────┼──────────────┐
│                        Server Side           │              │
├──────────────────────────────────────────────┼──────────────┤
│  ┌───────────────────────────────────────────▼──────────┐  │
│  │              server.js (Express + Socket.io)         │  │
│  │                                                       │  │
│  │  - Connection Management                             │  │
│  │  - Event Routing                                     │  │
│  │  - WebSocket Protocol Handler                        │  │
│  └───────────┬───────────────────────────┬───────────────┘  │
│              │                           │                  │
│  ┌───────────▼────────┐     ┌───────────▼────────────┐    │
│  │     rooms.js       │     │  drawing-state.js      │    │
│  │                    │     │                        │    │
│  │  - Room Management │     │  - Operation History  │    │
│  │  - User Tracking   │     │  - Undo/Redo Logic    │    │
│  │  - Color Assignment│     │  - State Consistency  │    │
│  └────────────────────┘     └────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## 🔄 Data Flow Diagram

### Drawing Event Flow

```
User Action (Mouse/Touch)
        │
        ▼
┌───────────────────┐
│  Canvas Manager   │
│  (canvas.js)      │
│                   │
│  1. Capture event │
│  2. Draw locally  │
│  3. Store path    │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  WebSocket Mgr    │
│  (websocket.js)   │
│                   │
│  1. Throttle      │
│  2. Serialize     │
│  3. Emit event    │
└────────┬──────────┘
         │
         │ Socket.io
         ▼
┌───────────────────┐
│  Server           │
│  (server.js)      │
│                   │
│  1. Receive event │
│  2. Validate      │
│  3. Broadcast     │
└────────┬──────────┘
         │
         ├─────────────────────┐
         │                     │
         ▼                     ▼
┌──────────────┐      ┌──────────────┐
│ Drawing State│      │ Other Clients│
│ (on draw-end)│      │ (real-time)  │
│              │      │              │
│ Store in     │      │ Draw on their│
│ history      │      │ canvas       │
└──────────────┘      └──────────────┘
```

### Undo/Redo Flow

```
User clicks Undo
        │
        ▼
┌───────────────────┐
│ WebSocket Manager │
│ Emit: 'undo'      │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Server            │
│                   │
│ 1. Call undo()    │
│    on DrawingState│
│ 2. Get active ops │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Broadcast to ALL  │
│ clients (including│
│ the requester)    │
│                   │
│ 'operation-undo'  │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ All Clients       │
│                   │
│ 1. Clear canvas   │
│ 2. Redraw active  │
│    operations     │
│ 3. Update UI      │
└───────────────────┘
```

## 🔌 WebSocket Protocol

### Message Types & Payloads

#### Client → Server

**join-room**
```javascript
{
  roomId: 'default',
  userName: 'User 123'
}
```

**draw-start**
```javascript
{
  x: 150,
  y: 200,
  color: '#FF0000',
  size: 5,
  tool: 'brush'
}
```

**drawing** (throttled to ~60fps)
```javascript
{
  x: 152,
  y: 202,
  color: '#FF0000',
  size: 5,
  tool: 'brush'
}
```

**draw-end**
```javascript
{
  path: [
    { x: 150, y: 200, color: '#FF0000', size: 5, tool: 'brush' },
    { x: 152, y: 202, color: '#FF0000', size: 5, tool: 'brush' },
    // ... more points
  ]
}
```

**cursor-move** (throttled to 50ms)
```javascript
{
  x: 300,
  y: 400
}
```

**undo / redo / clear-canvas**
```javascript
// No payload required
```

#### Server → Client

**room-joined**
```javascript
{
  success: true,
  user: {
    id: 'socket-id',
    name: 'User 123',
    color: '#FF6B6B',
    joinedAt: 1699564800000
  },
  users: [ /* array of all users */ ],
  operations: [ /* array of all active operations */ ],
  stateInfo: {
    totalOperations: 10,
    currentIndex: 9,
    canUndo: true,
    canRedo: false
  }
}
```

**remote-drawing**
```javascript
{
  userId: 'other-socket-id',
  data: {
    x: 152,
    y: 202,
    color: '#00FF00',
    size: 3,
    tool: 'brush'
  }
}
```

**operation-undo / operation-redo**
```javascript
{
  userId: 'socket-id-who-triggered',
  operations: [ /* array of active operations */ ],
  stateInfo: {
    totalOperations: 10,
    currentIndex: 8,
    canUndo: true,
    canRedo: true
  }
}
```

## 🎨 Canvas Drawing Strategy

### Path Optimization

**Challenge**: Capturing smooth drawing without excessive data
**Solution**: 
1. Collect points during drawing
2. Draw locally in real-time (immediate feedback)
3. Send individual points for real-time sync (throttled)
4. Send complete path only on draw-end for history

### Rendering Strategy

**Local Drawing**:
- Immediate rendering on local canvas
- No latency for the drawer
- Uses `lineTo()` and `stroke()` for smooth lines

**Remote Drawing**:
- Receive points and draw incrementally
- Maintains separate path buffer per user
- Clears buffer on draw-end

**Redrawing** (Undo/Redo):
- Clear entire canvas
- Iterate through active operations
- Redraw each complete path
- Optimized with `beginPath()` batching

### Smooth Line Drawing

```javascript
// Use round caps and joins for smooth appearance
ctx.lineCap = 'round';
ctx.lineJoin = 'round';

// Draw line segments
ctx.beginPath();
ctx.moveTo(from.x, from.y);
ctx.lineTo(to.x, to.y);
ctx.stroke();
```

## 🔄 Global Undo/Redo Implementation

### Design Decision: Server-Side State Management

**Why Server-Side?**
- Single source of truth
- Prevents desynchronization
- Handles conflicts automatically
- Simpler client implementation

### Operation History Structure

```javascript
{
  operations: [
    {
      id: 0,
      type: 'draw',
      userId: 'socket-1',
      path: [/* points */],
      timestamp: 1699564800000
    },
    {
      id: 1,
      type: 'draw',
      userId: 'socket-2',
      path: [/* points */],
      timestamp: 1699564801000
    }
  ],
  currentIndex: 1  // Points to the last active operation
}
```

### Undo Algorithm

```javascript
undo() {
  if (currentIndex < 0) return null;
  
  const undoneOperation = operations[currentIndex];
  currentIndex--;
  
  // All clients receive operations[0...currentIndex]
  // and redraw the canvas
  
  return {
    operations: operations.slice(0, currentIndex + 1),
    currentIndex
  };
}
```

### Conflict Resolution

**Scenario**: User A undoes User B's drawing

**Resolution**:
1. Server decrements `currentIndex`
2. All clients receive updated active operations
3. All clients redraw from scratch
4. User B's drawing temporarily hidden but not deleted
5. Can be restored with Redo

**Trade-off**: Complete redraw on every undo/redo
**Benefit**: Perfect consistency, simple implementation

## ⚡ Performance Optimizations

### 1. Event Throttling

**Drawing Events**: Max 60fps (16ms throttle)
```javascript
const now = Date.now();
if (now - this.lastDrawEmit < 16) return;
this.lastDrawEmit = now;
```

**Cursor Events**: Max 20fps (50ms throttle)
```javascript
if (now - this.lastCursorEmit < 50) return;
this.lastCursorEmit = now;
```

**Benefits**:
- Reduces network traffic by ~80-90%
- Prevents server overload
- Maintains smooth visual experience

### 2. Path Batching

**Strategy**: Send individual points during drawing (throttled), send complete path on draw-end

**Benefits**:
- Real-time visual feedback
- Complete paths stored in history
- Efficient network usage

### 3. Efficient Canvas Redrawing

**When to Redraw**:
- Only on undo/redo/clear operations
- Not on every remote drawing event

**How**:
```javascript
redrawCanvas(operations) {
  ctx.clearRect(0, 0, width, height);
  
  operations.forEach(op => {
    // Draw complete path in one operation
    ctx.beginPath();
    ctx.moveTo(op.path[0].x, op.path[0].y);
    for (let i = 1; i < op.path.length; i++) {
      ctx.lineTo(op.path[i].x, op.path[i].y);
    }
    ctx.stroke();
  });
}
```

### 4. Room Cleanup

**Strategy**: Auto-delete empty rooms after 1 hour
```javascript
if (room.users.size === 0) {
  setTimeout(() => {
    if (room.users.size === 0) {
      this.rooms.delete(roomId);
    }
  }, 3600000);
}
```

### 5. Client-Side Prediction

**Strategy**: Draw locally immediately, sync with server asynchronously

**Benefits**:
- Zero perceived latency for drawer
- Smooth user experience
- Network issues don't affect local drawing

## 🛡️ Conflict Resolution Strategy

### Overlapping Drawing Areas

**Approach**: Last-Draw-Wins (LDW)

**How It Works**:
1. Each drawing operation is timestamped
2. Operations applied in chronological order
3. Later drawings appear on top
4. No explicit conflict detection needed

**Example**:
```
User A draws at (100, 100) at t=1000ms
User B draws at (100, 100) at t=1001ms
Result: User B's drawing appears on top
```

### Simultaneous Undo/Redo

**Approach**: Sequential Processing

**How It Works**:
1. Server processes undo/redo sequentially
2. Each operation broadcasts state to all clients
3. Clients apply state updates in order
4. Socket.io guarantees message ordering

### Network Latency Handling

**Challenge**: Different users experience different latencies

**Solutions**:
1. **Local drawing**: Immediate local feedback
2. **Timestamps**: Operations ordered by server timestamp, not arrival time
3. **Reconciliation**: Periodic state sync (on join, on reconnect)

## 🔒 State Consistency Guarantees

### Server as Single Source of Truth

- All state mutations happen on server
- Clients are stateless (except UI state)
- On reconnect, client receives full state

### Consistency Model: **Eventual Consistency**

- Local operations appear immediately
- Server confirms and broadcasts
- All clients eventually converge to same state

### Recovery from Desync

**On Join**:
```javascript
socket.emit('room-joined', {
  operations: room.drawingState.getActiveOperations(),
  // Full state snapshot
});
```

**On Reconnect**:
- Client clears local state
- Rejoins room
- Receives fresh state snapshot
- Redraws canvas

## 📊 Scalability Considerations

### Current Limitations

- **Memory**: All operations stored in memory
- **Single Server**: No horizontal scaling
- **Room Cleanup**: Manual timeout-based cleanup

### Scaling Strategies (Future)

**For More Users**:
1. Implement operation limit per room (e.g., last 1000 operations)
2. Periodic canvas snapshots to reduce history size
3. Lazy loading of operation history

**For More Rooms**:
1. Database persistence (MongoDB, PostgreSQL)
2. Redis for real-time state
3. Multiple server instances with Socket.io adapter

**For Global Scale**:
1. CDN for static assets
2. Regional servers with room routing
3. WebRTC for peer-to-peer drawing (reduce server load)

## 🧪 Testing Strategies

### Manual Testing Scenarios

1. **Basic Drawing**: Single user drawing with different tools
2. **Multi-user Drawing**: 2-5 users drawing simultaneously
3. **Undo/Redo**: Test with interleaved operations from different users
4. **Network Issues**: Simulate disconnect/reconnect
5. **Rapid Actions**: Stress test with fast drawing/undo/redo

### Recommended Automated Tests

**Unit Tests**:
- DrawingState.addOperation()
- DrawingState.undo() / redo()
- RoomManager.addUser() / removeUser()

**Integration Tests**:
- WebSocket event flow
- Multi-client synchronization
- State consistency after operations

**Load Tests**:
- 10+ concurrent users in a room
- Rapid drawing events (simulate fast drawing)
- Rapid undo/redo operations

## 🎯 Design Trade-offs

### Trade-off 1: Complete Redraw vs. Incremental Updates

**Chosen**: Complete redraw on undo/redo
**Alternative**: Track inverse operations for incremental undo

**Reasoning**:
- ✅ Simpler implementation
- ✅ Guaranteed consistency
- ✅ Easier to reason about
- ❌ Slower with many operations (acceptable for typical use)

### Trade-off 2: Server-Side vs. Client-Side State

**Chosen**: Server-side state management
**Alternative**: Operational Transform (OT) or CRDT on client

**Reasoning**:
- ✅ Single source of truth
- ✅ Simpler conflict resolution
- ✅ Easier to implement
- ❌ Higher server load
- ❌ Requires server for all operations

### Trade-off 3: Real-time Points vs. Batch Paths

**Chosen**: Hybrid - real-time points (throttled) + complete paths
**Alternative**: Only send complete paths on draw-end

**Reasoning**:
- ✅ Real-time visual feedback
- ✅ Smooth drawing appearance
- ✅ Complete paths for history
- ❌ Slightly more network traffic

### Trade-off 4: Last-Draw-Wins vs. Explicit Conflict Resolution

**Chosen**: Last-Draw-Wins (LDW)
**Alternative**: Layer-based drawing, permission systems

**Reasoning**:
- ✅ Natural and intuitive
- ✅ Matches physical drawing behavior
- ✅ Zero configuration needed
- ❌ Can't prevent overwriting

## 📈 Future Architectural Improvements

1. **Operational Transform**: More sophisticated conflict resolution
2. **CRDT Integration**: Better offline support and P2P capabilities
3. **Canvas Snapshots**: Reduce history size with periodic snapshots
4. **Differential Sync**: Only sync changed regions, not entire canvas
5. **WebRTC Data Channels**: Peer-to-peer for lower latency
6. **Compression**: Compress drawing data before transmission
7. **Vector Storage**: Store as vector paths instead of pixel operations

## 🔍 Monitoring & Debugging

### Server Logs

```
✓ User connected: socket-abc123
✓ User 456 joined room: default
↶ Undo operation
✗ User disconnected: socket-abc123
```

### Health Endpoint

```
GET /health

Response:
{
  status: 'OK',
  stats: {
    totalRooms: 3,
    totalUsers: 7,
    rooms: [
      { id: 'default', userCount: 5, operationCount: 42 },
      { id: 'room2', userCount: 2, operationCount: 15 }
    ]
  }
}
```

### Client Console Logs

```
🎨 Initializing Collaborative Canvas...
✓ Connected to server
✓ Joined room: { user: {...}, users: [...] }
↶ Undo operation
🗑️ Canvas cleared
```

## 📚 References & Inspiration

- **HTML5 Canvas API**: Mozilla MDN Documentation
- **Socket.io**: Real-time bidirectional event-based communication
- **Operational Transform**: Google Wave white papers
- **Conflict-free Replicated Data Types**: Research papers on CRDTs

---

**Last Updated**: November 2025
**Version**: 1.0.0
