import type {Platform} from '@sd/interface';
const logger = console;
import {
	invoke,
	convertFileSrc as tauriConvertFileSrc
} from '@tauri-apps/api/core';
import {listen} from '@tauri-apps/api/event';
import {getCurrentWebviewWindow} from '@tauri-apps/api/webviewWindow';
import {ask, open, save} from '@tauri-apps/plugin-dialog';
import {open as shellOpen} from '@tauri-apps/plugin-shell';
import {
	beginDrag,
	onDragBegan,
	onDragEnded,
	onDragEntered,
	onDragLeft,
	onDragMoved
} from './lib/drag';

let _isDragging = false;

/**
 * Tauri platform implementation
 */
export const platform: Platform = {
	platform: 'tauri',

	async openDirectoryPickerDialog(opts) {
		logger.debug(`>>> Entering openDirectoryPickerDialog(opts=${opts})`);
		const result = await open({
			directory: true,
			multiple: opts?.multiple ?? false,
			title: opts?.title ?? 'Choose a folder'
		});

		logger.debug(`openDirectoryPickerDialog(opts=${opts}): result → ${result}`);
		logger.debug(`<<< Exiting openDirectoryPickerDialog(opts=${opts})`);
		return result;
	},

	async openFilePickerDialog(opts) {
		logger.debug(`>>> Entering openFilePickerDialog(opts=${opts})`);
		const result = await open({
			directory: false,
			multiple: opts?.multiple ?? false,
			title: opts?.title ?? 'Choose a file'
		});

		logger.debug(`openFilePickerDialog(opts=${opts}): result → ${result}`);
		logger.debug(`<<< Exiting openFilePickerDialog(opts=${opts})`);
		return result;
	},

	async saveFilePickerDialog(opts) {
		logger.debug(`>>> Entering saveFilePickerDialog(opts=${opts})`);
		const result = await save({
			title: opts?.title ?? 'Save file',
			defaultPath: opts?.defaultPath
		});

		logger.debug(`saveFilePickerDialog(opts=${opts}): result → ${result}`);
		logger.debug(`<<< Exiting saveFilePickerDialog(opts=${opts})`);
		return result;
	},

	openLink(url: string) {
		logger.debug(`>>> Entering openLink(url=${url})`);
		shellOpen(url);
		logger.debug(`<<< Exiting openLink(url=${url})`);
	},

	confirm(message: string, callback: (result: boolean) => void) {
		// window.confirm() is broken on WebView2 (Windows): returns true without showing a dialog.
		// Use Tauri's native dialog plugin on Windows. macOS/Linux webviews handle it fine.
		// TODO: Consider using ask() on all platforms for consistent native UX.
		if (navigator.platform.startsWith('Win')) {
			void ask(message, {title: 'Spacedrive', kind: 'warning'}).then(
				(result) => {
					callback(result);
				},
				() => {
					callback(false);
				}
			);
		} else {
			callback(window.confirm(message));
		}
	},

	convertFileSrc(filePath: string) {
		logger.debug(`>>> Entering convertFileSrc(filePath=${filePath})`);
		logger.debug(`<<< Exiting convertFileSrc(filePath=${filePath})`);
		return tauriConvertFileSrc(filePath);
	},

	async revealFile(filePath: string) {
		logger.debug(`>>> Entering revealFile(filePath=${filePath})`);
		await invoke('reveal_file', {path: filePath});
		logger.debug(`<<< Exiting revealFile(filePath=${filePath})`);
	},

	async shareFiles(filePaths: string[]) {
		logger.debug(`>>> Entering shareFiles(filePaths=${filePaths})`);
		await invoke('share_files', {paths: filePaths});
		logger.debug(`<<< Exiting shareFiles(filePaths=${filePaths})`);
	},

	async getAppsForPaths(paths: string[]) {
		logger.debug(`>>> Entering getAppsForPaths(paths=${paths})`);
		logger.debug(`<<< Exiting getAppsForPaths(paths=${paths})`);
		return await invoke<Array<{id: string; name: string; icon?: string}>>(
			'get_apps_for_paths',
			{paths}
		);
	},

	async openPathDefault(path: string) {
		logger.debug(`>>> Entering openPathDefault(path=${path})`);
		logger.debug(`<<< Exiting openPathDefault(path=${path})`);
		return await invoke<
			| {status: 'success'}
			| {status: 'file_not_found'; path: string}
			| {status: 'app_not_found'; app_id: string}
			| {status: 'permission_denied'; path: string}
			| {status: 'platform_error'; message: string}
		>('open_path_default', {path});
	},

	async openPathWithApp(path: string, appId: string) {
		logger.debug(`>>> Entering openPathWithApp(path=${path},appId=${appId})`);
		logger.debug(`<<< Exiting openPathWithApp(path=${path},appId=${appId})`);
		return await invoke<
			| {status: 'success'}
			| {status: 'file_not_found'; path: string}
			| {status: 'app_not_found'; app_id: string}
			| {status: 'permission_denied'; path: string}
			| {status: 'platform_error'; message: string}
		>('open_path_with_app', {path, appId});
	},

	async openPathsWithApp(paths: string[], appId: string) {
		logger.debug(`>>> Entering openPathsWithApp(paths=${paths},appId=${appId})`);
		logger.debug(`<<< Exiting openPathsWithApp(paths=${paths},appId=${appId})`);
		return await invoke<
			Array<
				| {status: 'success'}
				| {status: 'file_not_found'; path: string}
				| {status: 'app_not_found'; app_id: string}
				| {status: 'permission_denied'; path: string}
				| {status: 'platform_error'; message: string}
			>
		>('open_paths_with_app', {paths, appId});
	},

	async getSidecarPath(
		libraryId: string,
		contentUuid: string,
		kind: string,
		variant: string,
		format: string
	) {
		logger.debug(`>>> Entering getSidecarPath(libraryId=${libraryId},contentUuid=${contentUuid},kind=${kind},variant=${variant},format=${format})`);
		logger.debug(`<<< Exiting getSidecarPath(libraryId=${libraryId},contentUuid=${contentUuid},kind=${kind},variant=${variant},format=${format})`);
		return await invoke<string>('get_sidecar_path', {
			libraryId,
			contentUuid,
			kind,
			variant,
			format
		});
	},

	async updateMenuItems(items) {
		logger.debug(`>>> Entering updateMenuItems(items=${items})`);
		await invoke('update_menu_items', {items});
		logger.debug(`<<< Exiting updateMenuItems(items=${items})`);
	},

	async getCurrentLibraryId() {
		logger.debug('>>> Entering getCurrentLibraryId()');
		try {
			return await invoke<string>('get_current_library_id');
		} catch {
			logger.error('Exception in getCurrentLibraryId()');
			logger.debug('<<< Exiting getCurrentLibraryId()');
			return null;
		}
	},

	async setCurrentLibraryId(libraryId: string) {
		logger.debug(`>>> Entering setCurrentLibraryId(libraryId=${libraryId})`);
		await invoke('set_current_library_id', {libraryId});
		logger.debug(`<<< Exiting setCurrentLibraryId(libraryId=${libraryId})`);
	},

	async onLibraryIdChanged(callback: (libraryId: string) => void) {
		const unlisten = await listen<string>('library-changed', (event) => {
			callback(event.payload);
		});
		logger.debug(`onLibraryIdChanged(callback=${callback}): unlisten → ${unlisten}`);
		return unlisten;
	},

	async showWindow(window: any) {
		logger.debug(`>>> Entering showWindow(window=${window})`);
		await invoke('show_window', {window});
		logger.debug(`<<< Exiting showWindow(window=${window})`);
	},

	async closeWindow(label: string) {
		logger.debug(`>>> Entering closeWindow(label=${label})`);
		await invoke('close_window', {label});
		logger.debug(`<<< Exiting closeWindow(label=${label})`);
	},

	async toggleVoiceOverlay() {
		logger.debug('>>> Entering toggleVoiceOverlay()');
		await invoke('toggle_voice_overlay');
		logger.debug('<<< Exiting toggleVoiceOverlay()');
	},

	async onWindowEvent(event: string, callback: () => void) {
		const unlisten = await listen(event, () => {
			callback();
		});
		logger.debug(`onWindowEvent(event=${event},callback=${callback}): unlisten → ${unlisten}`);
		return unlisten;
	},

	getCurrentWindowLabel() {
		logger.debug('>>> Entering getCurrentWindowLabel()');
		const window = getCurrentWebviewWindow();
		logger.debug(`getCurrentWindowLabel(): window → ${window}`);
		return window.label;
	},

	async closeCurrentWindow() {
		logger.debug('>>> Entering closeCurrentWindow()');
		const window = getCurrentWebviewWindow();
		await window.close();
		logger.debug(`closeCurrentWindow(): window → ${window}`);
	},

	async getSelectedFileIds() {
		logger.debug('>>> Entering getSelectedFileIds()');
		logger.debug('<<< Exiting getSelectedFileIds()');
		return await invoke<string[]>('get_selected_file_ids');
	},

	async setSelectedFileIds(fileIds: string[]) {
		logger.debug(`>>> Entering setSelectedFileIds(fileIds=${fileIds})`);
		await invoke('set_selected_file_ids', {fileIds});
		logger.debug(`<<< Exiting setSelectedFileIds(fileIds=${fileIds})`);
	},

	async onSelectedFilesChanged(callback: (fileIds: string[]) => void) {
		const unlisten = await listen<string[]>(
			'selected-files-changed',
			(event) => {
				callback(event.payload);
			}
		);
		return unlisten;
	},

	async getAppVersion() {
		logger.debug('>>> Entering getAppVersion()');
		const {getVersion} = await import('@tauri-apps/api/app');
		logger.debug('<<< Exiting getAppVersion()');
		return await getVersion();
	},

	async getDaemonStatus() {
		logger.debug('>>> Entering getDaemonStatus()');
		return await invoke<{
			is_running: boolean;
			socket_path: string;
			server_url: string | null;
			started_by_us: boolean;
		}>('get_daemon_status');
		logger.debug('<<< Exiting getDaemonStatus()');
	},

	async startDaemonProcess() {
		logger.debug('>>> Entering startDaemonProcess()');
		await invoke('start_daemon_process');
		logger.debug('<<< Exiting startDaemonProcess()');
	},

	async stopDaemonProcess() {
		logger.debug('>>> Entering stopDaemonProcess()');
		await invoke('stop_daemon_process');
		logger.debug('<<< Exiting stopDaemonProcess()');
	},

	async onDaemonConnected(callback: () => void) {
		const unlisten = await listen('daemon-connected', () => {
			callback();
		});
		logger.debug(`onDaemonConnected(callback=${callback}): unlisten → ${unlisten}`);
		return unlisten;
	},

	async onDaemonDisconnected(callback: () => void) {
		const unlisten = await listen('daemon-disconnected', () => {
			callback();
		});
		logger.debug(`onDaemonDisconnected(callback=${callback}): unlisten → ${unlisten}`);
		return unlisten;
	},

	async onDaemonStarting(callback: () => void) {
		const unlisten = await listen('daemon-starting', () => {
			callback();
		});
		logger.debug(`onDaemonStarting(callback=${callback}): unlisten → ${unlisten}`);
		return unlisten;
	},

	async checkDaemonInstalled() {
		logger.debug('>>> Entering checkDaemonInstalled()');
		logger.debug('<<< Exiting checkDaemonInstalled()');
		return await invoke<boolean>('check_daemon_installed');
	},

	async installDaemonService() {
		logger.debug('>>> Entering installDaemonService()');
		await invoke('install_daemon_service');
		logger.debug('<<< Exiting installDaemonService()');
	},

	async uninstallDaemonService() {
		logger.debug('>>> Entering uninstallDaemonService()');
		await invoke('uninstall_daemon_service');
		logger.debug('<<< Exiting uninstallDaemonService()');
	},

	async openMacOSSettings() {
		logger.debug('>>> Entering openMacOSSettings()');
		await invoke('open_macos_settings');
		logger.debug('<<< Exiting openMacOSSettings()');
	},

	async applyMacOSStyling() {
		logger.debug('>>> Entering applyMacOSStyling()');
		await invoke('apply_macos_styling');
		logger.debug('<<< Exiting applyMacOSStyling()');
	},

	async resizeWindow(label: string, width: number, height: number) {
		logger.debug(`>>> Entering resizeWindow(label=${label},width=${width},height=${height})`);
		await invoke('resize_overlay_window', {label, width, height});
		logger.debug(`<<< Exiting resizeWindow(label=${label},width=${width},height=${height})`);
	},

	async startDrag(config) {
		logger.debug(`>>> Entering startDrag(config=${config})`);
		const currentWindow = getCurrentWebviewWindow();
		const sessionId = await beginDrag(
			{
				items: config.items.map((item) => ({
					id: item.id,
					kind: item.kind
				})),
				overlayUrl: '/drag-overlay',
				overlaySize: [200, 150],
				allowedOperations: config.allowedOperations
			},
			currentWindow.label
		);
		_isDragging = true;
		logger.debug(`startDrag(config=${config}): currentWindow → ${currentWindow}`);
		logger.debug(`startDrag(config=${config}): _isDragging → ${_isDragging}`);
		return sessionId;
	},

	async onDragEvent(event, callback) {
		logger.debug(`>>> Entering onDragEvent(event=${event},callback=${callback})`);
		const handlers: Record<
			string,
			(handler: (payload: any) => void) => Promise<() => void>
		> = {
			began: onDragBegan,
			moved: onDragMoved,
			entered: onDragEntered,
			left: onDragLeft,
			ended: onDragEnded
		};
		const handler = handlers[event];
		if (!handler) {
			throw new Error(`Unknown drag event: ${event}`);
		}
		const unlisten = await handler((payload: any) => {
			if (event === 'ended') {
				_isDragging = false;
			}
			callback(payload);
		});
		logger.debug(`onDragEvent(event=${event},callback=${callback}): unlisten → ${unlisten}`);
		return unlisten;
	},

	isDragging() {
		logger.debug('>>> Entering isDragging()');
		logger.debug('<<< Exiting isDragging()');
		return _isDragging;
	},

	async registerKeybind(id, accelerator, handler) {
		logger.debug(`>>> Entering registerKeybind(id=${id},accelerator=${accelerator},handler=${handler})`);
		// Use the global handler if available (initialized in keybinds.ts)
		if (window.__SPACEDRIVE__?.registerKeybind) {
			logger.debug(`<<< Exiting registerKeybind(id=${id},accelerator=${accelerator},handler=${handler})`);
			await window.__SPACEDRIVE__.registerKeybind(
				id,
				accelerator,
				handler
			);
		}
	},

	async unregisterKeybind(id) {
		logger.debug(`>>> Entering unregisterKeybind(id=${id})`);
		// Use the global handler if available (initialized in keybinds.ts)
		if (window.__SPACEDRIVE__?.unregisterKeybind) {
			await window.__SPACEDRIVE__.unregisterKeybind(id);
			logger.debug(`<<< Exiting unregisterKeybind(id=${id})`);
		}
	}
};
