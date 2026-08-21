const logger = console;
import { SpacedriveProvider, type SpacedriveClient } from "./contexts/SpacedriveContext";
import { ServerProvider } from "./contexts/ServerContext";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { RouterProvider } from "react-router-dom";
import { Dialogs, Toaster, TooltipProvider } from "@spacedrive/primitives";

import { explorerRoutes } from "./router";
import { useDaemonStatus } from "./hooks/useDaemonStatus";
import { DaemonDisconnectedOverlay } from "./components/overlays/DaemonDisconnectedOverlay";
import { DaemonStartupOverlay } from "./components/overlays/DaemonStartupOverlay";
import { DndProvider } from "./components/DndProvider";
import {
	TabManagerProvider,
	TabKeyboardHandler,
	useTabManager,
} from "./components/TabManager";
import { usePlatform } from "./contexts/PlatformContext";
import { useTheme } from "./hooks/useTheme";

interface ShellProps {
	client: SpacedriveClient;
}

function ThemeApplier() {
	logger.debug('>>> Entering ThemeApplier()');
	useTheme();
	logger.debug('<<< Exiting ThemeApplier()');
	return null;
}

function ShellWithTabs() {
	logger.debug('>>> Entering ShellWithTabs()');
	const { router } = useTabManager();

	logger.debug('<<< Exiting ShellWithTabs()');
	return (
		<DndProvider>
			<ThemeApplier />
			<RouterProvider router={router} />
		</DndProvider>
	);
}

/**
 * Tauri-specific wrapper that prevents Shell from rendering until daemon is connected.
 * This avoids the connection storm where hundreds of queries try to execute before daemon is ready.
 */
function ShellWithDaemonCheck() {
	logger.debug('>>> Entering ShellWithDaemonCheck()');
	const daemonStatus = useDaemonStatus();
	const { isConnected, isStarting } = daemonStatus;
	logger.debug(`ShellWithDaemonCheck(): daemonStatus → ${daemonStatus}`);

	logger.debug('<<< Exiting ShellWithDaemonCheck()');
	return (
		<>
			{isConnected ? (
				// Daemon connected - render full app
				<>
					<TabManagerProvider routes={explorerRoutes}>
						<TabKeyboardHandler />
						<ShellWithTabs />
					</TabManagerProvider>
					<Dialogs />
					<Toaster />
					<ReactQueryDevtools
						initialIsOpen={false}
						buttonPosition="bottom-right"
					/>
				</>
			) : (
				// Daemon not connected - show appropriate overlay
				<>
					<DaemonStartupOverlay show={isStarting} />
					{!isStarting && (
						<DaemonDisconnectedOverlay
							daemonStatus={daemonStatus}
						/>
					)}
				</>
			)}
		</>
	);
}

export function Shell({ client }: ShellProps) {
	logger.debug(`>>> Entering Shell(client=${client})`);
	const platform = usePlatform();
	const isTauri = platform.platform === "tauri";
	logger.debug(`Shell(client=${client}): platform → ${platform}`);
	logger.debug(`Shell(client=${client}): isTauri → ${isTauri}`);

	logger.debug(`<<< Exiting Shell(client=${client})`);
	return (
		<SpacedriveProvider client={client}>
			<ServerProvider>
				<TooltipProvider>
					{isTauri ? (
						// Tauri: Wait for daemon connection before rendering content
						<ShellWithDaemonCheck />
					) : (
						// Web: Render immediately (daemon connection handled differently)
						<>
							<TabManagerProvider routes={explorerRoutes}>
								<TabKeyboardHandler />
								<ShellWithTabs />
							</TabManagerProvider>
							<Dialogs />
							<Toaster />
							<ReactQueryDevtools
								initialIsOpen={false}
								buttonPosition="bottom-right"
							/>
						</>
					)}
				</TooltipProvider>
			</ServerProvider>
		</SpacedriveProvider>
	);
}