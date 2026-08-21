const logger = console;
/**
 * Data attribute used to mark elements as selectable
 */
export const SELECTABLE_DATA_ATTRIBUTE = "data-selectable";

/**
 * Get the index of a selectable element from its data attribute
 */
export function getElementIndex(element: Element): number | null {
	logger.debug(`>>> Entering getElementIndex(element=${element})`);
	const fileId = element.getAttribute("data-file-id");
	logger.debug(`getElementIndex(element=${element}): fileId → ${fileId}`);
	if (!fileId) return null;

	const index = element.getAttribute("data-index");
	logger.debug(`<<< Exiting getElementIndex(element=${element})`);
	return index ? parseInt(index, 10) : null;
}

/**
 * Get the file ID from a selectable element
 */
export function getElementFileId(element: Element): string | null {
	logger.debug(`>>> Entering getElementFileId(element=${element})`);
	logger.debug(`<<< Exiting getElementFileId(element=${element})`);
	return element.getAttribute("data-file-id");
}

/**
 * Check if element is marked as selectable
 */
export function isSelectable(element: Element): boolean {
	logger.debug(`>>> Entering isSelectable(element=${element})`);
	logger.debug(`<<< Exiting isSelectable(element=${element})`);
	return element.hasAttribute(SELECTABLE_DATA_ATTRIBUTE);
}

/**
 * Detect if running on Windows
 */
export function isWindows(): boolean {
	logger.debug('>>> Entering isWindows()');
	logger.debug('<<< Exiting isWindows()');
	return navigator.platform.toLowerCase().includes("win");
}