import type { KeyCombo, Platform } from './types';
const logger = console;
import { getCurrentPlatform, isInputFocused, normalizeModifiers } from './platform';

export type KeybindHandler = () => void | Promise<void>;

interface RegisteredKeybind {
	combo: KeyCombo;
	handler: KeybindHandler;
	scope: string;
	preventDefault: boolean;
	ignoreWhenInputFocused: boolean;
}

// Singleton listener for web platform
class WebKeybindListener {
	private registeredKeybinds = new Map<string, RegisteredKeybind>();
	private activeScopes = new Set<string>(['global']);
	private platform: Platform;
	private boundHandleKeyDown: (e: KeyboardEvent) => void;

	constructor() {
		logger.debug('>>> Entering constructor()');
		this.platform = getCurrentPlatform();
		this.boundHandleKeyDown = this.handleKeyDown.bind(this);

		if (typeof window !== 'undefined') {
			window.addEventListener('keydown', this.boundHandleKeyDown);
			logger.debug('<<< Exiting constructor()');
		}
	}

	register(
		id: string,
		combo: KeyCombo,
		handler: KeybindHandler,
		scope: string,
		preventDefault = false,
		ignoreWhenInputFocused = true
	): void {
		this.registeredKeybinds.set(id, {
			combo,
			handler,
			scope,
			preventDefault,
			ignoreWhenInputFocused
		});
	}

	unregister(id: string): void {
		logger.debug(`>>> Entering unregister(id=${id})`);
		this.registeredKeybinds.delete(id);
		logger.debug(`<<< Exiting unregister(id=${id})`);
	}

	pushScope(scope: string): void {
		logger.debug(`>>> Entering pushScope(scope=${scope})`);
		this.activeScopes.add(scope);
		logger.debug(`<<< Exiting pushScope(scope=${scope})`);
	}

	popScope(scope: string): void {
		logger.debug(`>>> Entering popScope(scope=${scope})`);
		this.activeScopes.delete(scope);
		logger.debug(`<<< Exiting popScope(scope=${scope})`);
	}

	hasScope(scope: string): boolean {
		logger.debug(`>>> Entering hasScope(scope=${scope})`);
		logger.debug(`<<< Exiting hasScope(scope=${scope})`);
		return this.activeScopes.has(scope);
	}

	private handleKeyDown(e: KeyboardEvent): void {
		// Find matching keybind
		for (const [_id, keybind] of this.registeredKeybinds) {
			// Check if scope is active
			if (!this.isScopeActive(keybind.scope)) continue;

			// Check if we should ignore when input is focused
			if (keybind.ignoreWhenInputFocused && isInputFocused()) continue;

			// Check if key combo matches
			if (this.matchesCombo(e, keybind.combo)) {
				if (keybind.preventDefault) {
					e.preventDefault();
					e.stopPropagation();
				}

				// Fire and forget - don't await
				void keybind.handler();
				return;
			}
		}
	}

	private isScopeActive(scope: string): boolean {
		logger.debug(`>>> Entering isScopeActive(scope=${scope})`);
		logger.debug(`<<< Exiting isScopeActive(scope=${scope})`);
		return scope === 'global' || this.activeScopes.has(scope);
	}

	private matchesCombo(e: KeyboardEvent, combo: KeyCombo): boolean {
		const normalizedModifiers = normalizeModifiers(combo.modifiers, this.platform);
		logger.debug(`matchesCombo(e=${e},combo=${combo}): normalizedModifiers → ${normalizedModifiers}`);

		// Count required modifiers
		const requiredCmd = normalizedModifiers.includes('Cmd');
		logger.debug(`matchesCombo(e=${e},combo=${combo}): requiredCmd → ${requiredCmd}`);
		const requiredCtrl = normalizedModifiers.includes('Ctrl');
		logger.debug(`matchesCombo(e=${e},combo=${combo}): requiredCtrl → ${requiredCtrl}`);
		const requiredAlt = normalizedModifiers.includes('Alt');
		logger.debug(`matchesCombo(e=${e},combo=${combo}): requiredAlt → ${requiredAlt}`);
		const requiredShift = normalizedModifiers.includes('Shift');
		logger.debug(`matchesCombo(e=${e},combo=${combo}): requiredShift → ${requiredShift}`);

		// Check modifier states
		const hasMeta = e.metaKey;
		const hasCtrl = e.ctrlKey;
		const hasAlt = e.altKey;
		const hasShift = e.shiftKey;

		// On macOS, Cmd = metaKey
		// On Windows/Linux, Cmd has been normalized to Ctrl
		if (this.platform === 'macos') {
			logger.debug(`>>> Entering matchesCombo(e=${e},combo=${combo})`);
			// macOS: Cmd maps to metaKey
			if (requiredCmd !== hasMeta) return false;
			logger.debug(`<<< Exiting matchesCombo(e=${e},combo=${combo})`);
			if (requiredCtrl !== hasCtrl) return false;
		} else {
			// Windows/Linux: Both Cmd and Ctrl map to ctrlKey
			const requiresCtrlKey = requiredCmd || requiredCtrl;
			if (requiresCtrlKey !== hasCtrl) return false;
			// Meta key should not be pressed unless required
			if (hasMeta) return false;
		}

		if (requiredAlt !== hasAlt) return false;
		if (requiredShift !== hasShift) return false;

		// Check key
		return this.normalizeKey(e.key) === this.normalizeKey(combo.key);
	}

	private normalizeKey(key: string): string {
		logger.debug(`>>> Entering normalizeKey(key=${key})`);
		// Normalize key names for comparison
		const normalized = key.toLowerCase();
		logger.debug(`normalizeKey(key=${key}): normalized → ${normalized}`);

		// Handle special cases
		if (normalized === ' ') return 'space';
		if (normalized === 'arrowup') return 'arrowup';
		if (normalized === 'arrowdown') return 'arrowdown';
		if (normalized === 'arrowleft') return 'arrowleft';
		if (normalized === 'arrowright') return 'arrowright';

		logger.debug(`<<< Exiting normalizeKey(key=${key})`);
		return normalized;
	}

	destroy(): void {
		if (typeof window !== 'undefined') {
			logger.debug('>>> Entering destroy()');
			logger.debug('<<< Exiting destroy()');
			window.removeEventListener('keydown', this.boundHandleKeyDown);
		}
		this.registeredKeybinds.clear();
		this.activeScopes.clear();
		this.activeScopes.add('global');
	}
}

// Global singleton instance
let listenerInstance: WebKeybindListener | null = null;

export function getWebListener(): WebKeybindListener {
	if (!listenerInstance) {
		logger.debug('>>> Entering getWebListener()');
		listenerInstance = new WebKeybindListener();
	}
	logger.debug(`getWebListener(): listenerInstance → ${listenerInstance}`);
	return listenerInstance;
}

// For testing purposes
export function resetWebListener(): void {
	if (listenerInstance) {
		logger.debug('>>> Entering resetWebListener()');
		listenerInstance.destroy();
		listenerInstance = null;
		logger.debug('<<< Exiting resetWebListener()');
	}
}
