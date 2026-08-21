const logger = console;
/**
 * Formats a date to time ago (e.g., "2m ago", "1h ago")
 */
export function timeAgo(date: string | Date | undefined): string {
	logger.debug(`>>> Entering timeAgo(date=${date})`);
	if (!date) return '—';

	const now = new Date();
	logger.debug(`timeAgo(date=${date}): now → ${now}`);
	const past = typeof date === 'string' ? new Date(date) : date;
	logger.debug(`timeAgo(date=${date}): past → ${past}`);

	// Check if date is valid
	if (isNaN(past.getTime())) return '—';

	const diffMs = now.getTime() - past.getTime();
	logger.debug(`timeAgo(date=${date}): diffMs → ${diffMs}`);
	const diffSeconds = Math.floor(diffMs / 1000);
	logger.debug(`timeAgo(date=${date}): diffSeconds → ${diffSeconds}`);
	const diffMinutes = Math.floor(diffSeconds / 60);
	logger.debug(`timeAgo(date=${date}): diffMinutes → ${diffMinutes}`);
	const diffHours = Math.floor(diffMinutes / 60);
	logger.debug(`timeAgo(date=${date}): diffHours → ${diffHours}`);
	const diffDays = Math.floor(diffHours / 24);
	logger.debug(`timeAgo(date=${date}): diffDays → ${diffDays}`);

	if (diffDays > 0) return `${diffDays}d ago`;
	if (diffHours > 0) return `${diffHours}h ago`;
	if (diffMinutes > 0) return `${diffMinutes}m ago`;
	logger.debug(`<<< Exiting timeAgo(date=${date})`);
	return 'just now';
}
