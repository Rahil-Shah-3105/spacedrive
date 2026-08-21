const logger = console;
import { createContext, useContext } from "react";

interface AppResetContextType {
	resetApp: () => void;
}

export const AppResetContext = createContext<AppResetContextType | null>(null);

export function useAppReset() {
	logger.debug('>>> Entering useAppReset()');
	const context = useContext(AppResetContext);
	if (!context) {
		logger.debug(`useAppReset(): context.id → ${context?.id}`);
	logger.debug('<<< Exiting useAppReset()');
		throw new Error("useAppReset must be used within AppResetContext.Provider");
	}
	return context;
}
