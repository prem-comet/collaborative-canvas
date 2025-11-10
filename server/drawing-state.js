/**
 * Drawing State Manager
 * Manages the operation history for undo/redo functionality
 */

class DrawingState {
    constructor() {
        // Operation history - stores all drawing operations
        this.operations = [];
        // Current position in history (for undo/redo)
        this.currentIndex = -1;
        // Operation counter for ordering
        this.operationCounter = 0;
    }
    
    /**
     * Add a new operation to the history
     * @param {Object} operation - The drawing operation
     * @returns {Object} The operation with added metadata
     */
    addOperation(operation) {
        // If we're not at the end of history, remove all operations after current index
        if (this.currentIndex < this.operations.length - 1) {
            this.operations = this.operations.slice(0, this.currentIndex + 1);
        }
        
        // Add operation metadata
        const op = {
            ...operation,
            id: this.operationCounter++,
            timestamp: Date.now()
        };
        
        this.operations.push(op);
        this.currentIndex++;
        
        return op;
    }
    
    /**
     * Undo the last operation
     * @returns {Object|null} Info about the undo action
     */
    undo() {
        if (this.currentIndex < 0) {
            return null; // Nothing to undo
        }
        
        const undoneOperation = this.operations[this.currentIndex];
        this.currentIndex--;
        
        return {
            success: true,
            operation: undoneOperation,
            currentIndex: this.currentIndex
        };
    }
    
    /**
     * Redo the last undone operation
     * @returns {Object|null} Info about the redo action
     */
    redo() {
        if (this.currentIndex >= this.operations.length - 1) {
            return null; // Nothing to redo
        }
        
        this.currentIndex++;
        const redoneOperation = this.operations[this.currentIndex];
        
        return {
            success: true,
            operation: redoneOperation,
            currentIndex: this.currentIndex
        };
    }
    
    /**
     * Get all active operations (up to current index)
     * @returns {Array} Array of active operations
     */
    getActiveOperations() {
        return this.operations.slice(0, this.currentIndex + 1);
    }
    
    /**
     * Get the full operation history
     * @returns {Array} All operations
     */
    getAllOperations() {
        return this.operations;
    }
    
    /**
     * Clear all operations
     */
    clear() {
        this.operations = [];
        this.currentIndex = -1;
        this.operationCounter = 0;
    }
    
    /**
     * Get state info
     * @returns {Object} Current state information
     */
    getStateInfo() {
        return {
            totalOperations: this.operations.length,
            currentIndex: this.currentIndex,
            canUndo: this.currentIndex >= 0,
            canRedo: this.currentIndex < this.operations.length - 1
        };
    }
}

module.exports = DrawingState;
