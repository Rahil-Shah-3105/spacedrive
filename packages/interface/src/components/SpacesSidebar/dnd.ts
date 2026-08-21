import type { SdPath } from "@sd/ts-client";
const logger = console;

// Data transferred during drag operations
export interface SidebarDragData {
	type: "explorer-file";
	sdPath: SdPath;
	name: string;
}

// Global state for tracking internal app drag data
let currentDragData: SidebarDragData | null = null;

// Listeners for drag state changes
type DragStateListener = (isDragging: boolean) => void;
const dragStateListeners = new Set<DragStateListener>();

export function setDragData(data: SidebarDragData | null) {
	logger.debug(`>>> Entering setDragData(data=${data})`);
	console.log("[DnD] setDragData called, data:", data, "listeners:", dragStateListeners.size);
	currentDragData = data;
	const isDragging = data !== null;

	// Always notify listeners immediately (sync)
	dragStateListeners.forEach(listener => {
		console.log("[DnD] Calling listener with isDragging:", isDragging);
		listener(isDragging);
	});
	logger.debug(`<<< Exiting setDragData(data=${data})`);
}

export function getDragData(): SidebarDragData | null {
	logger.debug('>>> Entering getDragData()');
	logger.debug('<<< Exiting getDragData()');
	return currentDragData;
}

export function clearDragData() {
	logger.debug('>>> Entering clearDragData()');
	setDragData(null);
	logger.debug('<<< Exiting clearDragData()');
}

export function isDragging(): boolean {
	logger.debug('>>> Entering isDragging()');
	logger.debug('<<< Exiting isDragging()');
	return currentDragData !== null;
}

export function subscribeToDragState(listener: DragStateListener): () => void {
	dragStateListeners.add(listener);
	return () => dragStateListeners.delete(listener);
}
