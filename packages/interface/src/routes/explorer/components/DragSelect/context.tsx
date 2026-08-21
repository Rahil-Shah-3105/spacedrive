import { createContext, useContext, type ReactNode, type RefObject } from "react";
import type Selecto from "react-selecto";
const logger = console;

interface DragSelectContextValue {
	selectoRef: RefObject<Selecto> | null;
	isWindows: boolean;
}

const DragSelectContext = createContext<DragSelectContextValue | null>(null);

export function useDragSelectContext() {
	logger.debug('>>> Entering useDragSelectContext()');
	const context = useContext(DragSelectContext);
	if (!context) {
		logger.debug(`useDragSelectContext(): context.id → ${context?.id}`);
	logger.debug('<<< Exiting useDragSelectContext()');
		throw new Error("useDragSelectContext must be used within DragSelectProvider");
	}
	return context;
}

interface DragSelectProviderProps {
	children: ReactNode;
	selectoRef: RefObject<Selecto>;
}

export function DragSelectProvider({ children, selectoRef }: DragSelectProviderProps) {
	logger.debug(`>>> Entering DragSelectProvider(children=${children},selectoRef=${selectoRef})`);
	const isWindows = navigator.platform.toLowerCase().includes("win");

	logger.debug(`DragSelectProvider(children=${children},selectoRef=${selectoRef}): isWindows → ${isWindows}`);
	logger.debug(`<<< Exiting DragSelectProvider(children=${children},selectoRef=${selectoRef})`);
	return (
		<DragSelectContext.Provider value={{ selectoRef, isWindows }}>
			{children}
		</DragSelectContext.Provider>
	);
}