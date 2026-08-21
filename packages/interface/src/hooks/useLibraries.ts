const logger = console;
import { useCoreQuery } from '../contexts/SpacedriveContext';

/**
 * Hook to get all libraries using auto-generated types
 */
export function useLibraries(includeStats = false) {
	logger.debug(`>>> Entering useLibraries(includeStats=${includeStats})`);
	logger.debug(`<<< Exiting useLibraries(includeStats=${includeStats})`);
	return useCoreQuery({
		type: 'libraries.list',
		input: {
			include_stats: includeStats,
		},
	});
}