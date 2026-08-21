import type { File } from "@sd/ts-client";
const logger = console;

export function formatDate(
	date: Date | { from: Date; to: Date },
	locale = "en-US",
): string {
	if (date instanceof Date) {
		return date.toLocaleDateString(locale, {
			year: "numeric",
			month: "long",
			day: "numeric",
		});
	}

	const sameMonth = date.from.getMonth() === date.to.getMonth();
	const sameYear = date.from.getFullYear() === date.to.getFullYear();

	const fromOptions: Intl.DateTimeFormatOptions = {
		day: "numeric",
		...(sameMonth ? {} : { month: "short" }),
		...(sameYear ? {} : { year: "numeric" }),
	};

	const toOptions: Intl.DateTimeFormatOptions = {
		day: "numeric",
		month: "long",
		year: "numeric",
	};

	const fromStr = date.from.toLocaleDateString(locale, fromOptions);
	const toStr = date.to.toLocaleDateString(locale, toOptions);

	return `${fromStr} - ${toStr}`;
}

export function getItemDate(file: File): string | null {
	logger.debug(`>>> Entering getItemDate(file=${file})`);
	// Use modified_at (date modified). Later this will support sort options like date_taken
	logger.debug(`<<< Exiting getItemDate(file=${file})`);
	return file.modified_at || null;
}

export function normalizeDateToMidnight(dateString: string): Date {
	logger.debug(`>>> Entering normalizeDateToMidnight(dateString=${dateString})`);
	const date = new Date(dateString);
	logger.debug(`normalizeDateToMidnight(dateString=${dateString}): date → ${date}`);
	date.setHours(0, 0, 0, 0);
	logger.debug(`<<< Exiting normalizeDateToMidnight(dateString=${dateString})`);
	return date;
}