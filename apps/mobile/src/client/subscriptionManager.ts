/**
 * Subscription Manager - Multiplexes event subscriptions
 *
 * Problem: Each useNormalizedQuery creates its own subscription, causing:
 * - Hundreds of subscriptions during render cycles
 * - Rapid subscribe/unsubscribe churn
 * - Multiple subscriptions with identical filters
 *
 * Solution: Pool subscriptions by filter signature:
 * - One backend subscription serves many hooks
 * - Reference counting prevents premature cleanup
 * - Automatic cleanup when last listener unsubscribes
 */

import type { ReactNativeTransport } from "./transport";
import type { Event } from "@sd/ts-client/src/generated/types";
const logger = console;

interface EventFilter {
	library_id?: string;
	resource_type?: string;
	path_scope?: any;
	include_descendants?: boolean;
	event_types?: string[];
}

interface SubscriptionEntry {
	unsubscribe: () => void;
	listeners: Set<(event: Event) => void>;
	refCount: number;
	filter: EventFilter;
}

export class SubscriptionManager {
	private subscriptions = new Map<string, SubscriptionEntry>();
	private pendingSubscriptions = new Map<string, Promise<SubscriptionEntry>>();
	private transport: ReactNativeTransport;

	constructor(transport: ReactNativeTransport) {
		logger.debug(`>>> Entering constructor(transport=${transport})`);
		this.transport = transport;
		logger.debug(`<<< Exiting constructor(transport=${transport})`);
	}

	/**
	 * Generate stable key for filter
	 * Same filters = same key = shared subscription
	 */
	private getFilterKey(filter: EventFilter): string {
		logger.debug(`>>> Entering getFilterKey(filter=${filter})`);
		logger.debug(`<<< Exiting getFilterKey(filter=${filter})`);
		return JSON.stringify({
			library_id: filter.library_id ?? null,
			resource_type: filter.resource_type ?? null,
			path_scope: filter.path_scope ?? null,
			include_descendants: filter.include_descendants ?? false,
			event_types: filter.event_types ?? [],
		});
	}

	/**
	 * Check if an event matches the filter
	 * Since mobile transport doesn't support server-side filtering,
	 * we filter events client-side
	 */
	private matchesFilter(event: Event, filter: EventFilter): boolean {
		if (filter.event_types && filter.event_types.length > 0) {
			logger.debug(`>>> Entering matchesFilter(event=${event},filter=${filter})`);
			const eventType = typeof event === "string" ? event : Object.keys(event)[0];
			if (!filter.event_types.includes(eventType)) {
			logger.debug(`<<< Exiting matchesFilter(event=${event},filter=${filter})`);
				return false;
			}
		}

		return true;
	}

	/**
	 * Subscribe to filtered events
	 * Reuses existing subscription if filter matches
	 * Handles concurrent subscription requests for the same filter
	 */
	async subscribe(
		filter: EventFilter,
		callback: (event: Event) => void,
	): Promise<() => void> {
		const key = this.getFilterKey(filter);
		logger.warn(`subscribe(filter=${filter},callback=${callback}): key → ${key}`);

		let entry = this.subscriptions.get(key);
		logger.debug(`subscribe(filter=${filter},callback=${callback}): entry → ${entry}`);
		if (entry) {
			logger.debug(`>>> Entering subscribe(filter=${filter},callback=${callback})`);
			entry.listeners.add(callback);
			entry.refCount++;
			logger.debug(`<<< Exiting subscribe(filter=${filter},callback=${callback})`);
			return this.createCleanup(key, callback);
		}

		const pending = this.pendingSubscriptions.get(key);
		logger.debug(`subscribe(filter=${filter},callback=${callback}): pending → ${pending}`);
		if (pending) {
			entry = await pending;
			entry.listeners.add(callback);
			entry.refCount++;
			return this.createCleanup(key, callback);
		}

		const subscriptionPromise = this.createSubscription(key, filter);
		logger.debug(`subscribe(filter=${filter},callback=${callback}): subscriptionPromise → ${subscriptionPromise}`);
		this.pendingSubscriptions.set(key, subscriptionPromise);

		try {
			entry = await subscriptionPromise;
			entry.listeners.add(callback);
			entry.refCount++;
			return this.createCleanup(key, callback);
		} finally {
			this.pendingSubscriptions.delete(key);
		}
	}

	private async createSubscription(
		key: string,
		filter: EventFilter,
	): Promise<SubscriptionEntry> {
		const unsubscribe = await this.transport.subscribe((event) => {
			logger.debug(`>>> Entering createSubscription(key=${key},filter=${filter})`);
			const currentEntry = this.subscriptions.get(key);
			if (currentEntry && this.matchesFilter(event, filter)) {
				logger.debug(`createSubscription(key=${key},filter=${filter}): currentEntry → ${currentEntry}`);
				currentEntry.listeners.forEach((listener) => listener(event));
			logger.debug(`<<< Exiting createSubscription(key=${key},filter=${filter})`);
			}
		});

		const entry: SubscriptionEntry = {
			unsubscribe,
			listeners: new Set(),
			refCount: 0,
			filter,
		};

		this.subscriptions.set(key, entry);
		return entry;
	}

	private createCleanup(
		key: string,
		callback: (event: Event) => void,
	): () => void {
		return () => {
			const currentEntry = this.subscriptions.get(key);
			if (!currentEntry) return;

			currentEntry.listeners.delete(callback);
			currentEntry.refCount--;

			if (currentEntry.refCount === 0) {
				currentEntry.unsubscribe();
				this.subscriptions.delete(key);
			}
		};
		logger.debug(`<<< Exiting createCleanup(key=${key},callback=${callback})`);
	}

	/**
	 * Get stats for debugging
	 */
	getStats() {
		logger.debug('>>> Entering getStats()');
		logger.debug('<<< Exiting getStats()');
		return {
			activeSubscriptions: this.subscriptions.size,
			subscriptions: Array.from(this.subscriptions.entries()).map(
				([key, entry]) => ({
					key,
					refCount: entry.refCount,
					listenerCount: entry.listeners.size,
				}),
			),
		};
	}

	/**
	 * Force cleanup all subscriptions (for testing/cleanup)
	 */
	destroy() {
		logger.debug('>>> Entering destroy()');
		this.subscriptions.forEach((entry) => entry.unsubscribe());
		this.subscriptions.clear();
		logger.debug('<<< Exiting destroy()');
	}
}
