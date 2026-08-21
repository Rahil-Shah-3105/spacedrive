import {
	ArrowsClockwise,
	CaretDown,
	CloudArrowUp,
	DeviceMobile,
	GearSix,
	MagnifyingGlass,
	Plus
} from '@phosphor-icons/react';
import {useLibraryMutation} from '@sd/ts-client';
import {CircleButton, Popover, usePopover} from '@spacedrive/primitives';
import clsx from 'clsx';
const logger = console;
import {useEffect, useMemo, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useCreateLibraryDialog} from '../../components/modals/CreateLibraryModal';
import {PairingModal} from '../../components/modals/PairingModal';
import {useSyncSetupDialog} from '../../components/modals/SyncSetupModal';
import {usePlatform} from '../../contexts/PlatformContext';
import {useSpacedriveClient} from '../../contexts/SpacedriveContext';
import {useLibraries} from '../../hooks/useLibraries';
import {TopBarItem, TopBarPortal} from '../../TopBar';
import {useAddStorageDialog} from '../explorer/components/AddStorageModal';

interface OverviewTopBarProps {
	libraryName?: string;
}

export function OverviewTopBar({libraryName}: OverviewTopBarProps) {
	logger.debug(`>>> Entering OverviewTopBar(libraryName=${libraryName})`);
	const [isPairingOpen, setIsPairingOpen] = useState(false);
	const navigate = useNavigate();
	const client = useSpacedriveClient();
	logger.debug(`OverviewTopBar(libraryName=${libraryName}): client → ${client}`);
	const platform = usePlatform();
	logger.debug(`OverviewTopBar(libraryName=${libraryName}): platform → ${platform}`);
	const {data: libraries} = useLibraries();
	const [currentLibraryId, setCurrentLibraryId] = useState<string | null>(
		() => client.getCurrentLibraryId() // Initialize from client
	);
	const librarySwitcher = usePopover();
	logger.debug(`OverviewTopBar(libraryName=${libraryName}): librarySwitcher → ${librarySwitcher}`);

	// Listen for library changes from client and update local state
	useEffect(() => {
		const handleLibraryChange = (newLibraryId: string) => {
			logger.debug(`>>> Entering handleLibraryChange(newLibraryId=${newLibraryId})`);
			setCurrentLibraryId(newLibraryId);
			logger.debug(`<<< Exiting handleLibraryChange(newLibraryId=${newLibraryId})`);
		};

		client.on('library-changed', handleLibraryChange);
		return () => {
			client.off('library-changed', handleLibraryChange);
		};
	}, [client]);

	// Auto-select first library on mount if none selected
	useEffect(() => {
		if (libraries && libraries.length > 0 && !currentLibraryId) {
			const firstLib = libraries[0];

			// Set library ID via platform (syncs to all windows on Tauri)
			if (platform.setCurrentLibraryId) {
				platform
					.setCurrentLibraryId(firstLib.id)
					.catch((err) =>
						console.error('Failed to set library ID:', err)
					);
			} else {
				// Web fallback - just update client
				client.setCurrentLibrary(firstLib.id);
			}
		}
	}, [libraries, currentLibraryId, client, platform]);

	const handleLibrarySwitch = (libraryId: string) => {
		logger.debug(`>>> Entering handleLibrarySwitch(libraryId=${libraryId})`);
		librarySwitcher.setOpen(false);

		// Set library ID via platform (syncs to all windows on Tauri)
		if (platform.setCurrentLibraryId) {
			platform
				.setCurrentLibraryId(libraryId)
				.catch((err) =>
					console.error('Failed to set library ID:', err)
				);
		} else {
			// Web fallback - just update client
			client.setCurrentLibrary(libraryId);
			logger.debug(`<<< Exiting handleLibrarySwitch(libraryId=${libraryId})`);
		}
	};

	const currentLibrary = libraries?.find(
		(lib) => lib.id === currentLibraryId
	);

	const handleAddStorage = () => {
		logger.debug('>>> Entering handleAddStorage()');
		useAddStorageDialog((sdPath) => {
			navigate(`/explorer?path=${encodeURIComponent(JSON.stringify(sdPath))}`);
		});
		logger.debug('<<< Exiting handleAddStorage()');
	};

	const handleSyncSetup = () => {
		logger.debug('>>> Entering handleSyncSetup()');
		useSyncSetupDialog();
		logger.debug('<<< Exiting handleSyncSetup()');
	};

	// Mutation for refreshing volume statistics
	const volumeRefreshMutation = useLibraryMutation('volumes.refresh');
	logger.debug(`OverviewTopBar(libraryName=${libraryName}): volumeRefreshMutation → ${volumeRefreshMutation}`);
	const [isRefreshing, setIsRefreshing] = useState(false);

	const handleRefresh = async () => {
		logger.debug('>>> Entering handleRefresh()');
		setIsRefreshing(true);
		try {
			const result = await volumeRefreshMutation.mutateAsync({
				force: false
			});
			console.log(
				`Volume refresh complete: ${result.volumes_refreshed} refreshed, ${result.volumes_failed} failed`
			);
		} catch (error) {
			logger.debug(`handleRefresh(): result → ${result}`);
			console.error('Failed to refresh volumes:', error);
		} finally {
			setIsRefreshing(false);
			logger.debug('<<< Exiting handleRefresh()');
		}
	};

	// Memoize TopBarItem children to prevent infinite re-renders
	const overviewTitleContent = useMemo(
		() => (
			<div className="flex items-center gap-3">
				<h1 className="text-ink text-xl font-bold">Overview</h1>
				<span className="text-ink-dull">•</span>
				<Popover.Root
					open={librarySwitcher.open}
					onOpenChange={librarySwitcher.setOpen}
				>
					<Popover.Trigger asChild>
						<button
							className={clsx(
								'flex h-8 items-center gap-2 rounded-full px-3 text-xs font-medium',
								'backdrop-blur-xl transition-all',
								'border-sidebar-line/30 border',
								'bg-sidebar-box/20 text-sidebar-inkDull hover:bg-sidebar-box/30 hover:text-sidebar-ink',
								'active:scale-95',
								!currentLibrary && 'text-ink-faint'
							)}
						>
							<span className="max-w-[200px] truncate">
								{currentLibrary?.name ||
									libraryName ||
									'Select Library'}
							</span>
							<CaretDown size={12} weight="bold" />
						</button>
					</Popover.Trigger>
					<Popover.Content className="min-w-[200px] p-2">
						<div className="space-y-1">
							{libraries && libraries.length > 1 && (
								<>
									{libraries.map((lib) => (
										<button
											key={lib.id}
											onClick={() =>
												handleLibrarySwitch(lib.id)
											}
											className={clsx(
												'w-full cursor-pointer rounded-md px-3 py-2 text-left text-sm',
												lib.id === currentLibraryId
													? 'bg-accent text-white'
													: 'text-ink hover:bg-app-selected'
											)}
										>
											{lib.name}
										</button>
									))}
									<div className="border-app-line my-1 border-t" />
								</>
							)}
							<button
								onClick={() => {
									logger.debug(`OverviewTopBar: overviewTitleContent → ${overviewTitleContent}`);
									librarySwitcher.setOpen(false);
									useCreateLibraryDialog();
								}}
								className="hover:bg-app-selected text-ink flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm font-medium"
							>
								<Plus size={16} weight="bold" />
								<span>New Library</span>
							</button>
							<button
								onClick={() => librarySwitcher.setOpen(false)}
								className="hover:bg-app-selected text-ink flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm font-medium"
							>
								<GearSix size={16} weight="bold" />
								<span>Library Settings</span>
							</button>
						</div>
					</Popover.Content>
				</Popover.Root>
			</div>
		),
		[
			libraries,
			currentLibrary,
			libraryName,
			currentLibraryId,
			librarySwitcher,
			handleLibrarySwitch
		]
	);

	const searchButton = useMemo(
		() => <CircleButton icon={MagnifyingGlass} title="Search" />,
		[]
	);

	const pairButton = useMemo(
		() => (
			<CircleButton
				icon={DeviceMobile}
				title="Pair Device"
				onClick={() => setIsPairingOpen(true)}
			>
				Pair
			</CircleButton>
		),
		[]
	);
	logger.debug(`OverviewTopBar: pairButton → ${pairButton}`);
	logger.debug(`OverviewTopBar: searchButton → ${searchButton}`);

	const syncButton = useMemo(
		() => (
			<CircleButton
				icon={CloudArrowUp}
				title="Setup Sync"
				onClick={handleSyncSetup}
			>
				Setup Sync
			</CircleButton>
		),
		[handleSyncSetup]
	);
	logger.debug(`OverviewTopBar: syncButton → ${syncButton}`);

	const refreshButton = useMemo(
		() => (
			<CircleButton
				icon={ArrowsClockwise}
				title="Refresh Statistics"
				onClick={handleRefresh}
				disabled={isRefreshing}
				className={clsx(isRefreshing && 'animate-spin')}
			>
				Refresh
			</CircleButton>
		),
		[handleRefresh, isRefreshing]
	);
	logger.debug(`OverviewTopBar: refreshButton → ${refreshButton}`);

	const addStorageButton = useMemo(
		() => (
			<CircleButton
				icon={Plus}
				className="!bg-accent hover:!bg-accent-deep !text-white"
				onClick={handleAddStorage}
			>
				Add Storage
			</CircleButton>
		),
		[handleAddStorage]
	);
	logger.debug(`OverviewTopBar: addStorageButton → ${addStorageButton}`);

	logger.debug(`<<< Exiting OverviewTopBar(libraryName=${libraryName})`);
	return (
		<>
			<TopBarPortal
				left={
					<>
						<TopBarItem
							id="overview-title"
							label="Overview"
							priority="high"
						>
							{overviewTitleContent}
						</TopBarItem>
					</>
				}
				right={
					<>
						<TopBarItem id="search" label="Search" priority="high">
							{searchButton}
						</TopBarItem>
						<TopBarItem
							id="pair-device"
							label="Pair Device"
							priority="normal"
							onClick={() => setIsPairingOpen(true)}
						>
							{pairButton}
						</TopBarItem>
						<TopBarItem
							id="setup-sync"
							label="Setup Sync"
							priority="low"
							onClick={handleSyncSetup}
						>
							{syncButton}
						</TopBarItem>
						<TopBarItem
							id="refresh"
							label="Refresh Statistics"
							priority="low"
							onClick={handleRefresh}
						>
							{refreshButton}
						</TopBarItem>
						<TopBarItem
							id="add-storage"
							label="Add Storage"
							priority="high"
							onClick={handleAddStorage}
						>
							{addStorageButton}
						</TopBarItem>
					</>
				}
			/>

			<PairingModal
				isOpen={isPairingOpen}
				onClose={() => setIsPairingOpen(false)}
			/>
		</>
	);
}
