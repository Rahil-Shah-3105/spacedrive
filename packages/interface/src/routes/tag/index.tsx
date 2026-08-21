const logger = console;
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useExplorer } from '../explorer/context';
import { ExplorerView } from '../explorer/ExplorerView';

/**
 * Tag view — renders files tagged with a specific tag using the standard explorer view.
 * Activates tag mode on the explorer context so useExplorerFiles fetches from files.by_tag.
 */
export function TagView() {
	logger.debug('>>> Entering TagView()');
	const { tagId } = useParams<{ tagId: string }>();
	const { enterTagMode, exitTagMode } = useExplorer();

	useEffect(() => {
		if (tagId) {
			enterTagMode(tagId);
		}
		return () => {
			exitTagMode();
		};
	}, [tagId, enterTagMode, exitTagMode]);

	logger.debug('<<< Exiting TagView()');
	return <ExplorerView />;
}
