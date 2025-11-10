# Quick Start Guide

## Installation Steps

Since you're on Windows, follow these steps:

### Option 1: Using Command Prompt (cmd)
1. Open Command Prompt (not PowerShell)
2. Navigate to the project:
   ```
   cd e:\Collab-Canvas\collaborative-canvas
   ```
3. Install dependencies:
   ```
   npm install
   ```
4. Start the server:
   ```
   npm start
   ```

### Option 2: Using PowerShell (if execution policy issue)
1. Run PowerShell as Administrator
2. Enable script execution (one-time):
   ```
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```
3. Then run:
   ```
   cd e:\Collab-Canvas\collaborative-canvas
   npm install
   npm start
   ```

### Option 3: Using VS Code Terminal
1. Open VS Code
2. Open the `collaborative-canvas` folder
3. Open terminal (Ctrl + `)
4. Change terminal to Command Prompt if needed (dropdown in terminal)
5. Run:
   ```
   npm install
   npm start
   ```

## Testing the Application

1. After starting the server, open your browser to: `http://localhost:3000`
2. Open multiple tabs/windows to simulate multiple users
3. Start drawing and see real-time synchronization!

## Testing Multi-User Features

### On Same Computer:
- Open 3-4 browser tabs to `http://localhost:3000`
- Draw in one tab, observe changes in others instantly
- Try undo/redo in different tabs
- Watch cursor positions update in real-time

### On Different Devices (Same Network):
1. Find your computer's IP address:
   ```
   ipconfig
   ```
   Look for "IPv4 Address" (e.g., 192.168.1.100)

2. On other devices, open:
   ```
   http://YOUR_IP:3000
   ```
   Example: `http://192.168.1.100:3000`

## Features to Test

✅ **Drawing Tools**:
- Switch between brush and eraser
- Change colors (preset or custom)
- Adjust brush size with slider or `[` `]` keys

✅ **Real-time Sync**:
- Draw in one window, see it appear in others immediately
- Multiple users drawing at the same time
- Cursor positions visible in real-time

✅ **Global Undo/Redo**:
- Undo in one window affects all users
- Redo works globally
- Operations maintain proper order

✅ **User Management**:
- See online users in the sidebar
- Each user gets a unique color
- User count updates in real-time

✅ **Keyboard Shortcuts**:
- `Ctrl+Z`: Undo
- `Ctrl+Y`: Redo
- `B`: Brush tool
- `E`: Eraser tool
- `[` / `]`: Decrease/Increase brush size

## Troubleshooting

**Port 3000 already in use?**
```
Error: listen EADDRINUSE: address already in use :::3000
```
Solution: Change port in `server/server.js` or stop other app using port 3000

**Can't connect from other devices?**
- Make sure firewall allows port 3000
- Ensure all devices are on same network
- Use correct IP address

**Drawings not syncing?**
- Check browser console for errors (F12)
- Verify server is running
- Check network connection

## What's Next?

Once the basic app is working, you can:

1. **Customize**: 
   - Change colors in `server/rooms.js` (userColors array)
   - Modify canvas size in `client/canvas.js`
   - Add more preset colors in `client/index.html`

2. **Enhance**:
   - Add more drawing tools (shapes, text)
   - Implement save/load functionality
   - Add user authentication
   - Create private rooms

3. **Deploy**:
   - Use services like Heroku, Railway, or Render
   - Add environment variables for configuration
   - Set up proper database for persistence

## Project Structure Reference

```
collaborative-canvas/
├── client/              ← Frontend (browser code)
│   ├── index.html      ← Main HTML page
│   ├── style.css       ← All styling
│   ├── canvas.js       ← Canvas drawing logic
│   ├── websocket.js    ← WebSocket connection
│   └── main.js         ← App initialization & UI
├── server/              ← Backend (Node.js)
│   ├── server.js       ← Main server file
│   ├── rooms.js        ← Room & user management
│   └── drawing-state.js ← Undo/redo history
├── package.json         ← Dependencies
├── README.md           ← User documentation
└── ARCHITECTURE.md     ← Technical details
```

## Key Files to Understand

1. **client/canvas.js**: How drawing works on the canvas
2. **client/websocket.js**: How real-time communication works
3. **server/server.js**: How server handles multiple users
4. **server/drawing-state.js**: How undo/redo is implemented

Happy coding! 🎨
