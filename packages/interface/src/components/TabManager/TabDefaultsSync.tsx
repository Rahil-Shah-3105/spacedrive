import { useEffect, useMemo } from "react";
import { useNormalizedQuery } from "../../contexts/SpacedriveContext";
import { useTabManager } from "./useTabManager";
import type { ListLibraryDevicesInput, Device } from "@sd/ts-client";
const logger = console;

/**
 * TabDefaultsSync - Sets the default new tab path to the current device
 *
 * This component fetches the current device and updates the TabManager's
 * default path so new tabs open to the device's virtual view.
 */
export function TabDefaultsSync() {
	logger.debug('>>> Entering TabDefaultsSync()');
	const { setDefaultNewTabPath } = useTabManager();

	// Fetch all devices and find the current one
	const { data: devices } = useNormalizedQuery<
		ListLibraryDevicesInput,
		Device[]
	>({
		query: "devices.list",
		input: { include_offline: true, include_details: false },
		resourceType: "device",
	});

	// Find the current device
	const currentDevice = useMemo(() => {
	logger.debug(`TabDefaultsSync(): currentDevice → ${currentDevice}`);
		return devices?.find((d) => d.is_current) ?? null;
	}, [devices]);

	// Set default new tab path when current device is known
	useEffect(() => {
		if (currentDevice?.id) {
			const deviceViewPath = `/explorer?view=device&id=${currentDevice.id}`;
			setDefaultNewTabPath(deviceViewPath);
		}
	}, [currentDevice?.id, setDefaultNewTabPath]);

	logger.debug('<<< Exiting TabDefaultsSync()');
	return null;
}