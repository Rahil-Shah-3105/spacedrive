import { SDMobileCore } from "sd-mobile-core";
import { ReactNativeTransport } from "./transport";
import { WIRE_METHODS } from "@sd/ts-client";
import type { Event } from "@sd/ts-client/generated/types";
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
 * Spacedrive client for React Native.
 * Manages the embedded core lifecycle and provides query/mutation methods.
 */
export class SpacedriveClient extends SimpleEventEmitter {
  private transport: ReactNativeTransport;
  private currentLibraryId: string | null = null;
  private initialized = false;
  private subscriptionManager: SubscriptionManager;

  constructor() {
    super();
	logger.debug('>>> Entering constructor()');
    this.transport = new ReactNativeTransport();
    this.subscriptionManager = new SubscriptionManager(this.transport);
	logger.debug('<<< Exiting constructor()');
  }

  /**
   * Initialize the embedded Spacedrive core.
   * @param deviceName Optional device name for identification
   */
  async initialize(deviceName?: string): Promise<void> {
    if (this.initialized) return;

    const result = await SDMobileCore.initialize(undefined, deviceName);
	logger.debug(`initialize(deviceName=${deviceName}): result → ${result}`);
    if (result !== 0) {
	logger.debug(`>>> Entering initialize(deviceName=${deviceName})`);
      throw new Error(`Failed to initialize core: error code ${result}`);
    }

    this.initialized = true;
	logger.debug(`initialize(deviceName=${deviceName}): this.initialized → ${this.initialized}`);
	logger.debug(`<<< Exiting initialize(deviceName=${deviceName})`);
  }

  /**
   * Check if the core is initialized.
   */
  isInitialized(): boolean {
	logger.debug('>>> Entering isInitialized()');
	logger.debug('<<< Exiting isInitialized()');
    return this.initialized;
  }

  /**
   * Set the current library context for queries.
   * @param emitEvent - Whether to emit library-changed event (default: true)
   */
  setCurrentLibrary(libraryId: string | null, emitEvent: boolean = true) {
	logger.debug(`>>> Entering setCurrentLibrary(libraryId=${libraryId},emitEvent=${emitEvent})`);
    this.currentLibraryId = libraryId;

    if (emitEvent && libraryId) {
	logger.debug(`setCurrentLibrary(libraryId=${libraryId},emitEvent=${emitEvent}): this.currentLibraryId → ${this.currentLibraryId}`);
      this.emit("library-changed", libraryId);
	logger.debug(`<<< Exiting setCurrentLibrary(libraryId=${libraryId},emitEvent=${emitEvent})`);
    }
  }

  /**
   * Get the current library ID.
   */
  getCurrentLibraryId(): string | null {
	logger.debug('>>> Entering getCurrentLibraryId()');
	logger.debug('<<< Exiting getCurrentLibraryId()');
    return this.currentLibraryId;
  }

  /**
   * Execute a wire method directly (used by useNormalizedQuery)
   * Matches the desktop client's execute method signature
   */
  async execute<I, O>(wireMethod: string, input: I): Promise<O> {
    const isQuery = wireMethod.startsWith("query:");
    const isAction = wireMethod.startsWith("action:");

    if (!isQuery && !isAction) {
      throw new Error(`Invalid wire method: ${wireMethod}`);
    }

    return this.transport.request<O>(wireMethod, {
      input,
      library_id: this.currentLibraryId ?? undefined,
    });
  }

  /**
   * Execute a core-level query (no library context required).
   */
  async coreQuery<T = unknown>(
    method: string,
    input: unknown = {},
  ): Promise<T> {
    const wireMethod = (WIRE_METHODS.coreQueries as any)[method];
    if (!wireMethod) {
	logger.debug(`>>> Entering coreQuery(method=${method},input=${input})`);
	logger.debug(`<<< Exiting coreQuery(method=${method},input=${input})`);
      throw new Error(`Unknown core query: ${method}`);
    }
    return this.transport.request<T>(wireMethod, { input });
  }

  /**
   * Execute a library-level query.
   */
  async libraryQuery<T = unknown>(
    method: string,
    input: unknown = {},
  ): Promise<T> {
    if (!this.currentLibraryId) {
	logger.debug(`>>> Entering libraryQuery(method=${method},input=${input})`);
      throw new Error("No library selected");
    }

    const wireMethod = (WIRE_METHODS.libraryQueries as any)[method];
	logger.debug(`libraryQuery(method=${method},input=${input}): wireMethod → ${wireMethod}`);
    if (!wireMethod) {
	logger.debug(`<<< Exiting libraryQuery(method=${method},input=${input})`);
      throw new Error(`Unknown library query: ${method}`);
    }

    return this.transport.request<T>(wireMethod, {
      input,
      library_id: this.currentLibraryId,
    });
  }

  /**
   * Execute a core-level action (mutation).
   */
  async coreAction<T = unknown>(
    method: string,
    input: unknown = {},
  ): Promise<T> {
    const wireMethod = (WIRE_METHODS.coreActions as any)[method];
    if (!wireMethod) {
	logger.debug(`>>> Entering coreAction(method=${method},input=${input})`);
	logger.debug(`<<< Exiting coreAction(method=${method},input=${input})`);
      throw new Error(`Unknown core action: ${method}`);
    }
    return this.transport.request<T>(wireMethod, { input });
  }

  /**
   * Execute a library-level action (mutation).
   */
  async libraryAction<T = unknown>(
    method: string,
    input: unknown = {},
  ): Promise<T> {
    if (!this.currentLibraryId) {
	logger.debug(`>>> Entering libraryAction(method=${method},input=${input})`);
      throw new Error("No library selected");
    }

    const wireMethod = (WIRE_METHODS.libraryActions as any)[method];
	logger.debug(`libraryAction(method=${method},input=${input}): wireMethod → ${wireMethod}`);
    if (!wireMethod) {
	logger.debug(`<<< Exiting libraryAction(method=${method},input=${input})`);
      throw new Error(`Unknown library action: ${method}`);
    }

    return this.transport.request<T>(wireMethod, {
      input,
      library_id: this.currentLibraryId,
    });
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
      path_scope?: any;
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
   * Shutdown the core and clean up resources.
   */
  destroy() {
	logger.debug('>>> Entering destroy()');
    this.subscriptionManager.destroy();
    this.transport.destroy();
    SDMobileCore.shutdown();
    this.initialized = false;
	logger.debug(`destroy(): this.initialized → ${this.initialized}`);
	logger.debug('<<< Exiting destroy()');
  }
}
