import type { Transport } from "./transport";
import { UnixSocketTransport, TcpSocketTransport, TauriTransport } from "./transport";
import type { Event } from "./generated/types";
const logger = console;

import { SubscriptionManager } from "./subscriptionManager";

/**
 * Simple event emitter for browser compatibility
 */
class SimpleEventEmitter {
	private listeners: Map<string, Set<Function>> = new Map();

	on(event: string, listener: Function) {
		logger.debug(`>>> Entering on(event=${event},listener=${listener})`);
		if (!this.listeners.has(event)) {
			this.listeners.set(event, new Set());
		}
		this.listeners.get(event)!.add(listener);
		logger.debug(`<<< Exiting on(event=${event},listener=${listener})`);
	}

	emit(event: string, ...args: any[]) {
		logger.debug(`>>> Entering emit(event=${event},args=${args})`);
		const listeners = this.listeners.get(event);
		if (listeners) {
			logger.debug(`emit(event=${event},args=${args}): listeners → ${listeners}`);
			listeners.forEach((listener) => listener(...args));
			logger.debug(`<<< Exiting emit(event=${event},args=${args})`);
		}
	}

	once(event: string, listener: Function) {
		logger.debug(`>>> Entering once(event=${event},listener=${listener})`);
		const onceWrapper = (...args: any[]) => {
			logger.debug(`>>> Entering onceWrapper(args=${args})`);
			listener(...args);
			this.off(event, onceWrapper);
			logger.debug(`<<< Exiting onceWrapper(args=${args})`);
		};
		this.on(event, onceWrapper);
		logger.debug(`<<< Exiting once(event=${event},listener=${listener})`);
	}

	off(event: string, listener: Function) {
		logger.debug(`>>> Entering off(event=${event},listener=${listener})`);
		const listeners = this.listeners.get(event);
		if (listeners) {
			logger.debug(`off(event=${event},listener=${listener}): listeners → ${listeners}`);
			listeners.delete(listener);
			logger.debug(`<<< Exiting off(event=${event},listener=${listener})`);
		}
	}
}

/**
 * Type-safe TypeScript client for Spacedrive
 *
 * This client mirrors the Swift client architecture with:
 * - Namespaced APIs (libraries, files, jobs, etc.)
 * - Type-safe operations using generated types
 * - Library context management
 * - Event subscription system
 */
export class SpacedriveClient extends SimpleEventEmitter {
	private transport: Transport;
	private currentLibraryId: string | null = null;
	private subscriptionManager: SubscriptionManager;

	constructor(transport: Transport) {
		super();
		logger.debug(`>>> Entering constructor(transport=${transport})`);
		this.transport = transport;
		this.subscriptionManager = new SubscriptionManager(transport);
		logger.debug(`constructor(transport=${transport}): this.transport → ${this.transport}`);
	}

	/**
	 * Create client for Bun/Node.js using Unix socket
	 */
	static fromSocket(socketPath: string): SpacedriveClient {
		logger.debug(`>>> Entering fromSocket(socketPath=${socketPath})`);
		logger.debug(`<<< Exiting fromSocket(socketPath=${socketPath})`);
		return new SpacedriveClient(new UnixSocketTransport(socketPath));
	}

	/**
	 * Create client for Bun/Node.js using TCP socket
	 * @param socketAddr - TCP address (e.g., "127.0.0.1:6969")
	 */
	static fromTcpSocket(socketAddr: string): SpacedriveClient {
		logger.debug(`>>> Entering fromTcpSocket(socketAddr=${socketAddr})`);
		logger.debug(`<<< Exiting fromTcpSocket(socketAddr=${socketAddr})`);
		return new SpacedriveClient(new TcpSocketTransport(socketAddr));
	}

	/**
	 * Create client for Tauri using IPC
	 */
	static fromTauri(
		invoke: (cmd: string, args?: any) => Promise<any>,
		listen: (
			event: string,
			handler: (event: any) => void,
		) => Promise<() => void>,
	): SpacedriveClient {
		logger.debug(`>>> Entering fromTauri(invoke=${invoke},listen=${listen})`);
		const client = new SpacedriveClient(new TauriTransport(invoke, listen));
		logger.debug(`fromTauri(invoke=${invoke},listen=${listen}): client → ${client}`);
		client.setupEventLogging();
		logger.debug(`<<< Exiting fromTauri(invoke=${invoke},listen=${listen})`);
		return client;
	}

	/**
	 * Setup global event logging (logs each event once)
	 */
	private setupEventLogging() {
		logger.debug('>>> Entering setupEventLogging()');
		// Event logging removed for production - enable in debug mode if needed
		logger.debug('<<< Exiting setupEventLogging()');
	}

	// MARK: - Library Context Management

	/**
	 * Get the currently active library ID
	 */
	getCurrentLibraryId(): string | null {
		logger.debug('>>> Entering getCurrentLibraryId()');
		logger.debug('<<< Exiting getCurrentLibraryId()');
		return this.currentLibraryId;
	}

	/**
	 * Set the currently active library
	 * @param emitEvent - Whether to emit library-changed event (default: true). Set to false when already triggered by external event.
	 */
	setCurrentLibrary(libraryId: string, emitEvent: boolean = true): void {
		this.currentLibraryId = libraryId;

		// Emit a library-changed event that hooks can listen to (unless already triggered externally)
		if (emitEvent) {
			logger.debug(`>>> Entering setCurrentLibrary(libraryId=${libraryId},emitEvent=${emitEvent})`);
			logger.debug(`setCurrentLibrary(libraryId=${libraryId},emitEvent=${emitEvent}): this.currentLibraryId → ${this.currentLibraryId}`);
			this.emit("library-changed", libraryId);
			logger.debug(`<<< Exiting setCurrentLibrary(libraryId=${libraryId},emitEvent=${emitEvent})`);
		}
	}

	/**
	 * Clear the currently active library
	 */
	clearCurrentLibrary(): void {
		logger.debug('>>> Entering clearCurrentLibrary()');
		this.currentLibraryId = null;
		logger.debug(`clearCurrentLibrary(): this.currentLibraryId → ${this.currentLibraryId}`);
	}

	/**
	 * Switch to a library by ID
	 * Verifies the library exists before switching
	 */
	async switchToLibrary(libraryId: string): Promise<void> {
		// Verify library exists by calling the query directly
		const libraries = await this.execute<{}, any[]>(
			"query:libraries.list",
			{},
		);
		const libraryExists = libraries.some(
			(lib: any) => lib.id === libraryId,
		);

		if (!libraryExists) {
			logger.debug(`>>> Entering switchToLibrary(libraryId=${libraryId})`);
			logger.debug(`<<< Exiting switchToLibrary(libraryId=${libraryId})`);
			throw new Error(`Library with ID '${libraryId}' not found`);
		}

		this.setCurrentLibrary(libraryId);
	}

	/**
	 * Get information about the currently active library
	 */
	async getCurrentLibraryInfo() {
		logger.debug('>>> Entering getCurrentLibraryInfo()');
		const libraryId = this.getCurrentLibraryId();
		if (!libraryId) return null;

		const libraries = await this.execute<{}, any[]>(
			"query:libraries.list",
			{},
		);
		logger.debug('<<< Exiting getCurrentLibraryInfo()');
		return libraries.find((lib: any) => lib.id === libraryId) ?? null;
	}

	/**
	 * Require a current library or throw
	 * @internal
	 */
	requireCurrentLibrary(): string {
		const libraryId = this.getCurrentLibraryId();
		logger.debug(`requireCurrentLibrary(): libraryId → ${libraryId}`);
		logger.debug('>>> Entering requireCurrentLibrary()');
		if (!libraryId) {
		logger.debug('<<< Exiting requireCurrentLibrary()');
			throw new Error(
				"This operation requires an active library. Use switchToLibrary() first.",
			);
		}
		return libraryId;
	}

	// MARK: - Core Execution Methods

	/**
	 * Execute a wire method with the given input
	 * This is the low-level method used by TanStack Query hooks
	 */
	async execute<I, O>(wireMethod: string, input: I): Promise<O> {
		// Determine if this is a query or action based on wire method prefix
		const isQuery = wireMethod.startsWith("query:");
		logger.debug(`execute(wireMethod=${wireMethod},input=${input}): isQuery → ${isQuery}`);
		const isAction = wireMethod.startsWith("action:");
		logger.debug(`execute(wireMethod=${wireMethod},input=${input}): isAction → ${isAction}`);

		if (!isQuery && !isAction) {
			logger.debug(`>>> Entering execute(wireMethod=${wireMethod},input=${input})`);
			logger.debug(`<<< Exiting execute(wireMethod=${wireMethod},input=${input})`);
			throw new Error(`Invalid wire method: ${wireMethod}`);
		}

		const request = isQuery
			? {
					Query: {
						method: wireMethod,
						library_id: this.currentLibraryId, // ← Sibling field!
						payload: input,
					},
				}
			: {
					Action: {
						method: wireMethod,
						library_id: this.currentLibraryId, // ← Sibling field!
						payload: input,
					},
				};

		const response = await this.transport.sendRequest(request);
		logger.debug(`execute(wireMethod=${wireMethod},input=${input}): response → ${response}`);

		// Handle different response formats
		if ("JsonOk" in response) {
			return response.JsonOk;
		} else if ("json" in response) {
			// Wire protocol uses lowercase "json" for success
			return response.json;
		} else if ("Error" in response || "error" in response) {
			const error = response.Error || response.error;
			throw new Error(
				`${isQuery ? "Query" : "Action"} failed: ${JSON.stringify(error)}`,
			);
		} else {
			throw new Error(`Unexpected response: ${JSON.stringify(response)}`);
		}
	}

	/**
	 * Subscribe to events from the daemon
	 */
	async subscribe(callback?: (event: Event) => void): Promise<() => void> {
		const unlisten = await this.transport.subscribe((event) => {
			if (callback) {
				callback(event);
			}
		});

		logger.debug(`subscribe(callback=${callback}): unlisten → ${unlisten}`);
		return unlisten;
	}

	/**
	 * Subscribe to filtered events from the daemon
	 * Uses subscription manager to multiplex connections
	 */
	async subscribeFiltered(
		filter: {
			resource_type?: string;
			path_scope?: import("./generated/types").SdPath;
			library_id?: string;
			include_descendants?: boolean;
			event_types?: string[];
		},
		callback: (event: Event) => void,
	): Promise<() => void> {
		logger.debug(`>>> Entering subscribeFiltered(filter=${filter},callback=${callback})`);
		logger.debug(`<<< Exiting subscribeFiltered(filter=${filter},callback=${callback})`);
		return this.subscriptionManager.subscribe(filter, callback);
	}

	/**
	 * Get subscription manager stats for debugging
	 */
	getSubscriptionStats() {
		logger.debug('>>> Entering getSubscriptionStats()');
		logger.debug('<<< Exiting getSubscriptionStats()');
		return this.subscriptionManager.getStats();
	}

	/**
	 * Ping the daemon to test connectivity
	 */
	async ping(): Promise<void> {
		const response = await this.transport.sendRequest("Ping");
		logger.debug(`ping(): response → ${response}`);

		if (response === "Pong") {
			logger.debug('>>> Entering ping()');
			logger.debug('<<< Exiting ping()');
			console.log("Ping successful!");
		} else {
			throw new Error(
				`Unexpected ping response: ${JSON.stringify(response)}`,
			);
		}
	}
}

// Export all types for convenience
export * from "./generated/types";
