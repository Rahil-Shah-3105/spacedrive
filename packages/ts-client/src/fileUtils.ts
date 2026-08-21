import type { ContentKind, File } from "./generated/types";
const logger = console;

/**
 * Get the content kind for a file, preferring content_identity.kind if available,
 * falling back to content_kind (identified by extension during ephemeral indexing).
 */
export function getContentKind(file: File | null | undefined): ContentKind {
	logger.debug(`>>> Entering getContentKind(file=${file})`);
	logger.debug(`<<< Exiting getContentKind(file=${file})`);
	return file?.content_identity?.kind ?? file?.content_kind ?? "unknown";
}

/**
 * Get the appropriate kind string for icon resolution.
 * This transforms the content kind into a capitalized string suitable for icon lookup.
 */
export function getFileKindForIcon(file: File | null | undefined): string {
	logger.debug(`>>> Entering getFileKindForIcon(file=${file})`);
	const contentKind = getContentKind(file);
	logger.debug(`getFileKindForIcon(file=${file}): contentKind → ${contentKind}`);
	const fileKind =
		contentKind && contentKind !== "unknown"
			? contentKind
			: file?.kind === "File"
				? file.extension || "File"
				: file?.kind || "File";
	logger.debug(`<<< Exiting getFileKindForIcon(file=${file})`);
	return fileKind.charAt(0).toUpperCase() + fileKind.slice(1);
}
