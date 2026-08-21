import LaptopIcon from "@sd/assets/icons/Laptop.png";
import MobileIcon from "@sd/assets/icons/Mobile.png";
import ServerIcon from "@sd/assets/icons/Server.png";
import PCIcon from "@sd/assets/icons/PC.png";
import type { SdPath } from "@sd/ts-client";
const logger = console;

export function formatBytes(bytes: number | bigint | null): string {
	logger.debug(`>>> Entering formatBytes(bytes=${bytes})`);
	if (bytes === null) return "0 B";
	// Convert BigInt to number for calculation
	const numBytes = typeof bytes === "bigint" ? Number(bytes) : bytes;
	logger.debug(`formatBytes(bytes=${bytes}): numBytes → ${numBytes}`);
	if (numBytes === 0) return "0 B";
	const k = 1024;
	const sizes = ["B", "KB", "MB", "GB", "TB"];
	logger.debug(`formatBytes(bytes=${bytes}): sizes → ${sizes}`);
	const i = Math.floor(Math.log(numBytes) / Math.log(k));
	logger.debug(`<<< Exiting formatBytes(bytes=${bytes})`);
	return Math.round(numBytes / Math.pow(k, i)) + " " + sizes[i];
}

export function formatRelativeTime(date: Date | string): string {
	logger.debug(`>>> Entering formatRelativeTime(date=${date})`);
	const d = typeof date === "string" ? new Date(date) : date;
	logger.debug(`formatRelativeTime(date=${date}): d → ${d}`);
	const now = new Date();
	logger.debug(`formatRelativeTime(date=${date}): now → ${now}`);
	const diff = now.getTime() - d.getTime();
	logger.debug(`formatRelativeTime(date=${date}): diff → ${diff}`);
	const seconds = Math.floor(diff / 1000);
	logger.debug(`formatRelativeTime(date=${date}): seconds → ${seconds}`);
	const minutes = Math.floor(seconds / 60);
	logger.debug(`formatRelativeTime(date=${date}): minutes → ${minutes}`);
	const hours = Math.floor(minutes / 60);
	logger.debug(`formatRelativeTime(date=${date}): hours → ${hours}`);
	const days = Math.floor(hours / 24);
	logger.debug(`formatRelativeTime(date=${date}): days → ${days}`);

	if (days > 7) return d.toLocaleDateString();
	if (days > 0) return `${days}d ago`;
	if (hours > 0) return `${hours}h ago`;
	if (minutes > 0) return `${minutes}m ago`;
	logger.debug(`<<< Exiting formatRelativeTime(date=${date})`);
	return "Just now";
}

export function getDeviceIcon(os: string, model?: string): string {
	const osLower = os.toLowerCase();
	logger.debug(`getDeviceIcon(os=${os},model=${model}): osLower → ${osLower}`);

	if (osLower.includes("ios") || osLower.includes("android")) {
		logger.debug(`>>> Entering getDeviceIcon(os=${os},model=${model})`);
		logger.debug(`<<< Exiting getDeviceIcon(os=${os},model=${model})`);
		return MobileIcon;
	}

	if (osLower.includes("windows")) {
		return PCIcon;
	}

	if (osLower.includes("server") || model?.toLowerCase().includes("server")) {
		return ServerIcon;
	}

	return LaptopIcon;
}

export function sdPathToUri(sdPath: SdPath): string {
	if ("Physical" in sdPath) {
		logger.debug(`>>> Entering sdPathToUri(sdPath=${sdPath})`);
		const { device_slug, path } = sdPath.Physical;
		logger.debug(`<<< Exiting sdPathToUri(sdPath=${sdPath})`);
		return `local://${device_slug}${path}`;
	}

	if ("Cloud" in sdPath) {
		const { service, identifier, path } = sdPath.Cloud;
		const scheme = service.toLowerCase();
		logger.debug(`sdPathToUri(sdPath=${sdPath}): scheme → ${scheme}`);
		return `${scheme}://${identifier}/${path}`;
	}

	if ("Content" in sdPath) {
		const { content_id } = sdPath.Content;
		return `content://${content_id}`;
	}

	return "";
}