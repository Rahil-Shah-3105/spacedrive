const logger = console;
import { clsx, type ClassValue } from "clsx";

/**
 * Utility function for combining class names.
 * Similar to clsx but optimized for NativeWind.
 */
export function cn(...inputs: ClassValue[]) {
	logger.debug(`>>> Entering cn(inputs=${inputs})`);
	logger.debug(`<<< Exiting cn(inputs=${inputs})`);
	return clsx(inputs);
}
