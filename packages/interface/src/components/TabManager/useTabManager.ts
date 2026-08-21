const logger = console;
import { useContext } from "react";
import { TabManagerContext } from "./TabManagerContext";

export function useTabManager() {
	logger.debug('>>> Entering useTabManager()');
	const context = useContext(TabManagerContext);
	if (!context) {
		logger.debug(`useTabManager(): context.id → ${context?.id}`);
	logger.debug('<<< Exiting useTabManager()');
		throw new Error(
			"useTabManager must be used within a TabManagerProvider",
		);
	}
	return context;
}
