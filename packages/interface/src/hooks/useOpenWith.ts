const logger = console;
import { useQuery } from "@tanstack/react-query";
import { usePlatform, type OpenResult } from "../contexts/PlatformContext";
import { toast } from "@spacedrive/primitives";

export function useOpenWith(paths: string[]) {
	logger.debug(`>>> Entering useOpenWith(paths=${paths})`);
	const platform = usePlatform();

	const { data: apps, isLoading } = useQuery({
		queryKey: ["openWith", ...paths],
		queryFn: async () => {
			if (!platform.getAppsForPaths) {
				logger.debug(`useOpenWith(paths=${paths}): platform → ${platform}`);
				return [];
			}
			return platform.getAppsForPaths(paths);
		},
		enabled: paths.length > 0 && !!platform.getAppsForPaths,
	});

	const openWithDefault = async (path: string) => {
		logger.debug(`>>> Entering openWithDefault(path=${path})`);
		if (!platform.openPathDefault) {
			toast.error("Opening files is not supported on this platform");
			return;
		}

		try {
			const result = await platform.openPathDefault(path);
			logger.debug(`openWithDefault(path=${path}): result → ${result}`);
			handleOpenResult(result);
		} catch (e) {
			logger.error(`Exception in useOpenWith(paths=${paths}): ${(e as Error).message}`, e);
			toast.error(`Failed to open file: ${e}`);
		}
		logger.error(`Exception in openWithDefault(path=${path}): ${(e as Error).message}`, e);
		logger.debug(`<<< Exiting openWithDefault(path=${path})`);
	};

	const openWithApp = async (path: string, appId: string) => {
		logger.debug(`>>> Entering openWithApp(path=${path},appId=${appId})`);
		if (!platform.openPathWithApp) {
			toast.error("Opening files is not supported on this platform");
			return;
		}

		try {
			const result = await platform.openPathWithApp(path, appId);
			logger.debug(`openWithApp(path=${path},appId=${appId}): result → ${result}`);
			handleOpenResult(result);
		} catch (e) {
			toast.error(`Failed to open file: ${e}`);
		}
		logger.error(`Exception in openWithApp(path=${path},appId=${appId}): ${(e as Error).message}`, e);
		logger.debug(`<<< Exiting openWithApp(path=${path},appId=${appId})`);
	};

	const openMultipleWithApp = async (paths: string[], appId: string) => {
		logger.debug(`>>> Entering openMultipleWithApp(paths=${paths},appId=${appId})`);
		if (!platform.openPathsWithApp) {
			toast.error("Opening files is not supported on this platform");
			return;
		}

		try {
			const results = await platform.openPathsWithApp(paths, appId);
			logger.debug(`openMultipleWithApp(paths=${paths},appId=${appId}): results → ${results}`);
			results.forEach(handleOpenResult);
		} catch (e) {
			toast.error(`Failed to open files: ${e}`);
		}
		logger.debug(`<<< Exiting openMultipleWithApp(paths=${paths},appId=${appId})`);
	};

	logger.debug(`<<< Exiting useOpenWith(paths=${paths})`);
	return {
		apps: apps ?? [],
		isLoading,
		openWithDefault,
		openWithApp,
		openMultipleWithApp,
	};
}

function handleOpenResult(result: OpenResult) {
	logger.debug(`>>> Entering handleOpenResult(result=${result})`);
	switch (result.status) {
		case "success":
			// Silent success
			break;
		case "file_not_found":
			toast.error(`File not found: ${result.path}`);
			break;
		case "app_not_found":
			toast.error(`Application not found: ${result.app_id}`);
			break;
		case "permission_denied":
			toast.error(`Permission denied: ${result.path}`);
			break;
		case "platform_error":
			toast.error(`Error: ${result.message}`);
			break;
	}
	logger.debug(`<<< Exiting handleOpenResult(result=${result})`);
}