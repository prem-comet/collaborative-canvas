/**
 * Main Application Entry Point
 * Initializes and connects all modules
 */

// Global instances
let canvasManager;
let wsManager;

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    console.log('🎨 Initializing Collaborative Canvas...');
    
    // Initialize canvas manager
    canvasManager = new CanvasManager('drawing-canvas');
    window.canvasManager = canvasManager; // Make globally accessible
    
    // Initialize WebSocket manager
    wsManager = new WebSocketManager(canvasManager);
    window.wsManager = wsManager; // Make globally accessible for canvas.js
    
    // Setup UI event listeners
    setupToolControls();
    setupColorControls();
    setupBrushSizeControl();
    setupActionControls();
    setupKeyboardShortcuts();
    
    console.log('✓ Application initialized');
});

/**
 * Setup tool controls (brush, eraser)
 */
function setupToolControls() {
    const brushBtn = document.getElementById('brush-tool');
    const eraserBtn = document.getElementById('eraser-tool');
    
    brushBtn.addEventListener('click', () => {
        canvasManager.setTool('brush');
        brushBtn.classList.add('active');
        eraserBtn.classList.remove('active');
    });
    
    eraserBtn.addEventListener('click', () => {
        canvasManager.setTool('eraser');
        eraserBtn.classList.add('active');
        brushBtn.classList.remove('active');
    });
}

/**
 * Setup color controls
 */
function setupColorControls() {
    const colorPicker = document.getElementById('color-picker');
    const presetColors = document.querySelectorAll('.color-preset');
    
    // Color picker
    colorPicker.addEventListener('input', (e) => {
        canvasManager.setColor(e.target.value);
        
        // Switch back to brush if using eraser
        const brushBtn = document.getElementById('brush-tool');
        const eraserBtn = document.getElementById('eraser-tool');
        if (canvasManager.currentTool === 'eraser') {
            brushBtn.classList.add('active');
            eraserBtn.classList.remove('active');
        }
    });
    
    // Preset colors
    presetColors.forEach(btn => {
        btn.addEventListener('click', () => {
            const color = btn.dataset.color;
            colorPicker.value = color;
            canvasManager.setColor(color);
            
            // Switch back to brush if using eraser
            const brushBtn = document.getElementById('brush-tool');
            const eraserBtn = document.getElementById('eraser-tool');
            if (canvasManager.currentTool === 'eraser') {
                brushBtn.classList.add('active');
                eraserBtn.classList.remove('active');
            }
        });
    });
}

/**
 * Setup brush size control
 */
function setupBrushSizeControl() {
    const brushSizeSlider = document.getElementById('brush-size');
    const brushSizeValue = document.getElementById('brush-size-value');
    
    brushSizeSlider.addEventListener('input', (e) => {
        const size = parseInt(e.target.value);
        canvasManager.setBrushSize(size);
        brushSizeValue.textContent = `${size}px`;
    });
}

/**
 * Setup action controls (undo, redo, clear)
 */
function setupActionControls() {
    const undoBtn = document.getElementById('undo-btn');
    const redoBtn = document.getElementById('redo-btn');
    const clearBtn = document.getElementById('clear-btn');
    
    undoBtn.addEventListener('click', () => {
        wsManager.emitUndo();
    });
    
    redoBtn.addEventListener('click', () => {
        wsManager.emitRedo();
    });
    
    clearBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear the canvas? This will affect all users.')) {
            wsManager.emitClear();
        }
    });
}

/**
 * Setup keyboard shortcuts
 */
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl+Z or Cmd+Z: Undo
        if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
            e.preventDefault();
            wsManager.emitUndo();
        }
        
        // Ctrl+Y or Cmd+Shift+Z: Redo
        if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
            e.preventDefault();
            wsManager.emitRedo();
        }
        
        // B: Brush tool
        if (e.key === 'b' || e.key === 'B') {
            document.getElementById('brush-tool').click();
        }
        
        // E: Eraser tool
        if (e.key === 'e' || e.key === 'E') {
            document.getElementById('eraser-tool').click();
        }
        
        // [ and ]: Decrease/Increase brush size
        if (e.key === '[') {
            const slider = document.getElementById('brush-size');
            const newValue = Math.max(1, parseInt(slider.value) - 2);
            slider.value = newValue;
            slider.dispatchEvent(new Event('input'));
        }
        
        if (e.key === ']') {
            const slider = document.getElementById('brush-size');
            const newValue = Math.min(50, parseInt(slider.value) + 2);
            slider.value = newValue;
            slider.dispatchEvent(new Event('input'));
        }
    });
}

// Handle window unload
window.addEventListener('beforeunload', () => {
    if (wsManager && wsManager.socket) {
        wsManager.socket.disconnect();
    }
});
