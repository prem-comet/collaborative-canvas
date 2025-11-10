/**
 * Canvas Drawing Module
 * Handles all canvas operations including drawing, erasing, and rendering
 */

class CanvasManager {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // Drawing state
        this.isDrawing = false;
        this.currentTool = 'brush'; // 'brush' or 'eraser'
        this.currentColor = '#000000';
        this.brushSize = 3;
        
        // Path optimization - store current stroke
        this.currentPath = [];
        this.lastPoint = null;
        
        // For smooth drawing
        this.requestAnimationFrameId = null;
        
        // Initialize canvas size
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Setup event listeners
        this.setupEventListeners();
    }
    
    resizeCanvas() {
        // Get container size
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        
        // Set canvas size to 80% of container, max 1200x800
        const width = Math.min(rect.width * 0.9, 1200);
        const height = Math.min(rect.height * 0.9, 800);
        
        // Store current canvas data
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        
        // Resize canvas
        this.canvas.width = width;
        this.canvas.height = height;
        
        // Restore canvas data
        this.ctx.putImageData(imageData, 0, 0);
        
        // Reapply context settings
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
    }
    
    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
        this.canvas.addEventListener('mousemove', (e) => this.draw(e));
        this.canvas.addEventListener('mouseup', () => this.stopDrawing());
        this.canvas.addEventListener('mouseleave', () => this.stopDrawing());
        
        // Touch events for mobile
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            const mouseEvent = new MouseEvent('mouseup', {});
            this.canvas.dispatchEvent(mouseEvent);
        });
    }
    
    getCanvasCoordinates(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }
    
    startDrawing(e) {
        this.isDrawing = true;
        const point = this.getCanvasCoordinates(e);
        
        // Initialize current path
        this.currentPath = [{
            x: point.x,
            y: point.y,
            color: this.currentColor,
            size: this.brushSize,
            tool: this.currentTool
        }];
        
        this.lastPoint = point;
        
        // Draw initial point
        this.drawPoint(point.x, point.y);
        
        // Emit drawing start event for WebSocket
        if (window.wsManager) {
            window.wsManager.emitDrawStart({
                x: point.x,
                y: point.y,
                color: this.currentColor,
                size: this.brushSize,
                tool: this.currentTool
            });
        }
    }
    
    draw(e) {
        if (!this.isDrawing) {
            // Emit cursor position even when not drawing
            const point = this.getCanvasCoordinates(e);
            if (window.wsManager) {
                window.wsManager.emitCursorMove(point.x, point.y);
            }
            return;
        }
        
        const point = this.getCanvasCoordinates(e);
        
        // Add point to current path
        this.currentPath.push({
            x: point.x,
            y: point.y,
            color: this.currentColor,
            size: this.brushSize,
            tool: this.currentTool
        });
        
        // Draw line from last point to current point
        this.drawLine(this.lastPoint, point);
        this.lastPoint = point;
        
        // Emit drawing event for WebSocket (throttled)
        if (window.wsManager) {
            window.wsManager.emitDrawing({
                x: point.x,
                y: point.y,
                color: this.currentColor,
                size: this.brushSize,
                tool: this.currentTool
            });
        }
    }
    
    stopDrawing() {
        if (!this.isDrawing) return;
        
        this.isDrawing = false;
        
        // Emit drawing end event with complete path for history
        if (window.wsManager && this.currentPath.length > 0) {
            window.wsManager.emitDrawEnd(this.currentPath);
        }
        
        this.currentPath = [];
        this.lastPoint = null;
    }
    
    drawPoint(x, y) {
        this.ctx.fillStyle = this.currentTool === 'eraser' ? '#FFFFFF' : this.currentColor;
        this.ctx.beginPath();
        this.ctx.arc(x, y, this.brushSize / 2, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawLine(from, to) {
        this.ctx.strokeStyle = this.currentTool === 'eraser' ? '#FFFFFF' : this.currentColor;
        this.ctx.lineWidth = this.brushSize;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        this.ctx.beginPath();
        this.ctx.moveTo(from.x, from.y);
        this.ctx.lineTo(to.x, to.y);
        this.ctx.stroke();
    }
    
    // Draw a path from another user
    drawRemotePath(pathData) {
        if (!pathData || pathData.length === 0) return;
        
        const firstPoint = pathData[0];
        
        // Set drawing style
        this.ctx.strokeStyle = firstPoint.tool === 'eraser' ? '#FFFFFF' : firstPoint.color;
        this.ctx.lineWidth = firstPoint.size;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        // Draw the path
        this.ctx.beginPath();
        this.ctx.moveTo(firstPoint.x, firstPoint.y);
        
        for (let i = 1; i < pathData.length; i++) {
            this.ctx.lineTo(pathData[i].x, pathData[i].y);
        }
        
        this.ctx.stroke();
        
        // Draw first point
        this.ctx.fillStyle = this.ctx.strokeStyle;
        this.ctx.beginPath();
        this.ctx.arc(firstPoint.x, firstPoint.y, firstPoint.size / 2, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    // Redraw entire canvas from operation history
    redrawCanvas(operations) {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw each operation
        operations.forEach(op => {
            if (op.type === 'draw' && op.path) {
                this.drawRemotePath(op.path);
            }
        });
    }
    
    // Clear the canvas
    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    // Setters
    setTool(tool) {
        this.currentTool = tool;
    }
    
    setColor(color) {
        this.currentColor = color;
        if (this.currentTool === 'eraser') {
            this.currentTool = 'brush'; // Switch back to brush when color changes
        }
    }
    
    setBrushSize(size) {
        this.brushSize = size;
    }
    
    // Get canvas state as data URL (for saving/loading)
    getCanvasState() {
        return this.canvas.toDataURL();
    }
    
    // Load canvas state from data URL
    loadCanvasState(dataURL) {
        const img = new Image();
        img.onload = () => {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.drawImage(img, 0, 0);
        };
        img.src = dataURL;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CanvasManager;
}
