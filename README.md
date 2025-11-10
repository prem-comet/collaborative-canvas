# Real-Time Collaborative Drawing Canvas

A multi-user drawing application where multiple people can draw simultaneously on the same canvas with real-time synchronization, built with vanilla JavaScript and WebSockets.

![Collaborative Canvas](https://img.shields.io/badge/Status-Ready-success)
![Node.js](https://img.shields.io/badge/Node.js-14%2B-green)
![Socket.io](https://img.shields.io/badge/Socket.io-4.6-blue)

## ✨ Features

### Core Features
- **Real-time Drawing Synchronization**: See other users' drawings as they draw (not after they finish)
- **Drawing Tools**: 
  - Brush with customizable colors and sizes
  - Eraser tool
  - Preset color palette
  - Adjustable brush size (1-50px)
- **Multi-user Support**: Multiple users can draw simultaneously
- **User Indicators**: 
  - See where other users are currently drawing (cursor positions)
  - Color-coded user identification
  - Online user list with real-time updates
- **Global Undo/Redo**: Works across all users
- **Clear Canvas**: Synchronized canvas clearing
- **Responsive Design**: Works on desktop and mobile devices

### Advanced Features
- **Path Optimization**: Smooth drawing with optimized path rendering
- **Event Throttling**: Efficient network usage with throttled events
- **Conflict Resolution**: Handles overlapping drawing areas gracefully
- **Auto-reconnection**: Automatically reconnects on connection loss
- **Keyboard Shortcuts**: Quick access to tools and actions

## 🚀 Quick Start

### Prerequisites
- Node.js 14.x or higher
- npm or yarn

### Installation

1. **Clone or navigate to the project directory**:
   ```bash
   cd collaborative-canvas
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   npm start
   ```

4. **Open your browser**:
   - Navigate to `http://localhost:3000`
   - Open multiple browser tabs/windows to test collaboration

### Development Mode

For auto-restart on file changes:
```bash
npm run dev
```

## 🎮 Usage

### Drawing
- **Mouse**: Click and drag to draw
- **Touch**: Touch and drag on mobile devices

### Tools
- **Brush (B)**: Default drawing tool
- **Eraser (E)**: Erase parts of the drawing

### Keyboard Shortcuts
- `Ctrl+Z` / `Cmd+Z`: Undo
- `Ctrl+Y` / `Cmd+Shift+Z`: Redo
- `B`: Switch to Brush tool
- `E`: Switch to Eraser tool
- `[`: Decrease brush size
- `]`: Increase brush size

### Color Selection
- Use the color picker for custom colors
- Click preset color swatches for quick selection

## 🧪 Testing with Multiple Users

To test the collaborative features:

1. Start the server with `npm start`
2. Open `http://localhost:3000` in multiple browser windows/tabs
3. Or share your local IP address (e.g., `http://192.168.1.x:3000`) with devices on the same network
4. Start drawing in one window and observe real-time updates in others

## 📁 Project Structure

```
collaborative-canvas/
├── client/                 # Frontend files
│   ├── index.html         # Main HTML structure
│   ├── style.css          # Styling and responsive design
│   ├── canvas.js          # Canvas drawing logic
│   ├── websocket.js       # WebSocket client manager
│   └── main.js           # Application initialization
├── server/                # Backend files
│   ├── server.js         # Express + Socket.io server
│   ├── rooms.js          # Room management logic
│   └── drawing-state.js  # Operation history manager
├── package.json          # Dependencies and scripts
├── README.md            # This file
└── ARCHITECTURE.md      # Technical architecture details
```

## 🔧 Configuration

### Port Configuration
Default port is 3000. To change:
- Set environment variable: `PORT=4000 npm start`
- Or modify `server/server.js`: `const PORT = 4000;`

### Room Configuration
By default, all users join the 'default' room. To implement custom rooms:
- Modify the `join-room` event in `client/websocket.js`
- Add UI for room selection

## ⚠️ Known Limitations

1. **Canvas State Persistence**: Canvas state is not persisted to disk. When the server restarts, all drawings are lost.
2. **Maximum Users**: While there's no hard limit, performance may degrade with 20+ simultaneous users.
3. **Canvas Size**: Fixed maximum canvas size of 1200x800px.
4. **Browser Compatibility**: Works best on modern browsers (Chrome, Firefox, Safari, Edge). IE not supported.
5. **Network Latency**: High latency connections may experience slight drawing delays.

## 🐛 Known Issues

- Cursor positions may appear slightly offset on different screen sizes
- Mobile touch scrolling may interfere with drawing on some devices
- Very rapid undo/redo operations may occasionally cause slight desync

## 🛠️ Performance Considerations

- **Event Throttling**: Drawing events throttled to ~60fps, cursor events to 20fps
- **Path Batching**: Complete paths sent on draw-end for history, reducing network traffic
- **Efficient Redrawing**: Canvas redraws only when necessary (undo/redo/clear)
- **Memory Management**: Room cleanup after 1 hour of inactivity

## 📊 API Endpoints

### HTTP Endpoints
- `GET /`: Serves the main application
- `GET /health`: Server health check and statistics

### WebSocket Events

**Client → Server:**
- `join-room`: Join a drawing room
- `draw-start`: Start drawing stroke
- `drawing`: Drawing in progress (throttled)
- `draw-end`: Complete stroke (saves to history)
- `cursor-move`: Cursor position update (throttled)
- `undo`: Undo last operation
- `redo`: Redo last undone operation
- `clear-canvas`: Clear entire canvas

**Server → Client:**
- `room-joined`: Confirmation with room state
- `user-joined`: New user joined notification
- `user-left`: User left notification
- `users-update`: Updated user list
- `remote-draw-start`: Another user started drawing
- `remote-drawing`: Another user is drawing
- `remote-draw-end`: Another user finished stroke
- `remote-cursor`: Another user's cursor position
- `operation-undo`: Undo operation performed
- `operation-redo`: Redo operation performed
- `canvas-cleared`: Canvas was cleared
- `state-update`: Operation state update

## 🎯 Future Enhancements

- [ ] Database persistence (MongoDB/PostgreSQL)
- [ ] User authentication and named users
- [ ] Private rooms with invite links
- [ ] Additional drawing tools (shapes, text, fill bucket)
- [ ] Canvas export (PNG, SVG)
- [ ] Drawing history playback
- [ ] Layer support
- [ ] Chat functionality
- [ ] Drawing permissions/moderation

## 📝 Time Spent

**Total Development Time**: ~12-15 hours

Breakdown:
- Planning & Architecture: 2 hours
- Frontend Development: 4 hours
- Backend Development: 3 hours
- WebSocket Integration: 3 hours
- Testing & Debugging: 2 hours
- Documentation: 2 hours

## 📄 License

MIT License - Feel free to use this project for learning or as a starting point for your own applications.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## 📧 Support

For questions or issues, please open an issue on the repository.

---

**Built with ❤️ using vanilla JavaScript, HTML5 Canvas, Node.js, Express, and Socket.io**
