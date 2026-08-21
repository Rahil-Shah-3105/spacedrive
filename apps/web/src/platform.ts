import type { Platform } from "@sd/interface/platform";
const logger = console;

/**
 * Web platform implementation for Spacedrive server
 *
 * This provides a minimal platform abstraction for the web client.
 * Unlike Tauri, web platform cannot access native file system or daemon state directly.
 */
export const platform: Platform = {
	platform: "web",

	openLink(url: string) {
		logger.debug(`>>> Entering openLink(url=${url})`);
		window.open(url, "_blank", "noopener,noreferrer");
		logger.debug(`<<< Exiting openLink(url=${url})`);
	},

	// sd-server serves the UI, RPC, and sidecars from a single origin, so the
	// sidecar base URL is wherever this page was loaded from. Without this the
	// ServerContext never gets a serverUrl and thumbnails silently never load.
	async getDaemonStatus() {
		logger.debug('>>> Entering getDaemonStatus()');
		logger.debug('<<< Exiting getDaemonStatus()');
		return {
			is_running: true,
			socket_path: "",
			server_url: window.location.origin,
			started_by_us: false,
		};
	},

	confirm(message: string, callback: (result: boolean) => void) {
		callback(window.confirm(message));
	},

	// Web-specific implementations (no native capabilities)
	// File pickers, daemon control, etc. are not available on web
};
