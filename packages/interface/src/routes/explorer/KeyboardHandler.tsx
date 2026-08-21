const logger = console;
import { useExplorerKeyboard } from "./hooks/useExplorerKeyboard";

/**
 * Invisible component that handles keyboard events
 * Rendered separately to avoid causing parent rerenders
 */
export function KeyboardHandler() {
logger.debug('>>> Entering KeyboardHandler()');
  useExplorerKeyboard();
logger.debug('<<< Exiting KeyboardHandler()');
  return null;
}