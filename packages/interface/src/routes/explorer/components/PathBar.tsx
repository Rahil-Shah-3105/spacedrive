import {
	CaretRight,
	CircleDashedIcon,
	CircleIcon,
	Eye,
	Folder
} from '@phosphor-icons/react';
import LaptopIcon from '@sd/assets/icons/Laptop.png';
import type {Device, SdPath} from '@sd/ts-client';
import {
	getDeviceIcon,
	useLibraryMutation,
	useNormalizedQuery
} from '@sd/ts-client';
import {Button, CircleButton, Popover, usePopover} from '@spacedrive/primitives';
import clsx from 'clsx';
const logger = console;
import {motion} from 'framer-motion';
import {useEffect, useState} from 'react';
import {useExplorer} from '../context';
import {useSelection} from '../SelectionContext';
import {sdPathToUri} from '../utils';
import {useAddStorageDialog} from './AddStorageModal';

interface PathBarProps {
	path: SdPath;
	devices: Map<string, Device>;
	onNavigate: (path: SdPath) => void;
}

interface PathSegment {
	name: string;
	path: SdPath;
}

function getCurrentDirectoryName(sdPath: SdPath): string {
	if ('Physical' in sdPath) {
		const parts = sdPath.Physical.path.split('/').filter(Boolean);
		return parts[parts.length - 1] || '/';
	}

	if ('Cloud' in sdPath) {
		const parts = sdPath.Cloud.path.split('/').filter(Boolean);
		return parts[parts.length - 1] || sdPath.Cloud.identifier;
	}

	if ('Content' in sdPath) {
		return 'Content';
	}

	return '';
}

function parsePathSegments(sdPath: SdPath): PathSegment[] {
	if ('Physical' in sdPath) {
		const {device_slug, path} = sdPath.Physical;
		const parts = path.split('/').filter(Boolean);

		return [
			{
				name: `/`,
				path: {
					Physical: {
						device_slug,
						path: '/'
					}
				}
			},
			...parts.map((part, index) => ({
				name: part,
				path: {
					Physical: {
						device_slug,
						path: '/' + parts.slice(0, index + 1).join('/')
					}
				}
			}))
		];
	}

	if ('Cloud' in sdPath) {
		const {service, identifier, path} = sdPath.Cloud;
		const parts = path.split('/').filter(Boolean);

		return [
			{
				name: identifier,
				path: {
					Cloud: {
						service,
						identifier,
						path: ''
					}
				}
			},
			...parts.map((part, index) => ({
				name: part,
				path: {
					Cloud: {
						service,
						identifier,
						path: parts.slice(0, index + 1).join('/')
					}
				}
			}))
		];
	}

	return [];
}

function IndexIndicator({path}: {path: SdPath}) {
	logger.debug(`>>> Entering IndexIndicator(path=${path})`);
	const popover = usePopover();
	const enableIndexing = useLibraryMutation('locations.enable_indexing');
	logger.debug(`IndexIndicator(path=${path}): popover → ${popover}`);
	logger.debug(`IndexIndicator(path=${path}): enableIndexing → ${enableIndexing}`);
	const {clearSelection} = useSelection();
	const {setInspectorVisible} = useExplorer();

	// Fetch all locations
	const {data: locationsData} = useNormalizedQuery({
		query: 'locations.list',
		input: null,
		resourceType: 'location'
	});

	const locations = (locationsData as any)?.locations ?? [];
	logger.debug(`IndexIndicator(path=${path}): locations → ${locations}`);

	// Find location that contains this path
	const matchingLocation = (() => {
		if ('Physical' in path) {
			const pathStr = path.Physical.path;
			// Find location with longest matching prefix
			return locations
				.filter((loc: any) => {
					if (!loc.sd_path || !('Physical' in loc.sd_path))
						return false;
					const locPath = loc.sd_path.Physical.path;
					return pathStr.startsWith(locPath);
				})
				.sort((a: any, b: any) => {
					const aPath =
						'Physical' in a.sd_path!
							? a.sd_path!.Physical.path
							: '';
					const bPath =
						'Physical' in b.sd_path!
							? b.sd_path!.Physical.path
							: '';
					return bPath.length - aPath.length;
				})[0];
		}
		return undefined;
	})();

	const isIndexed =
		matchingLocation?.index_mode !== undefined &&
		matchingLocation.index_mode !== 'none';

	logger.debug(`<<< Exiting IndexIndicator(path=${path})`);
	return (
		<Popover.Root open={popover.open} onOpenChange={popover.setOpen}>
			<Popover.Trigger asChild>
				<CircleButton
					icon={isIndexed ? CircleIcon : CircleDashedIcon}
					active={!isIndexed}
					className={isIndexed ? '!text-accent' : undefined}
					title={isIndexed ? 'Location is indexed' : 'Not indexed'}
				/>
			</Popover.Trigger>
			<Popover.Content>
				<div className="p-2">
					{matchingLocation ? (
						<>
							<div className="mb-2">
								<div className="px-2 py-1.5">
									<div className="text-ink text-xs font-semibold">
										{matchingLocation.name}
									</div>
									<div className="text-ink-dull mt-0.5 text-xs">
										{isIndexed
											? `Indexed (${matchingLocation.index_mode})`
											: 'Not indexed'}
									</div>
								</div>
							</div>

							<div className="border-app-line my-2 border-t" />

							<div>
								{!isIndexed && (
									<button
										onClick={async () => {
											await enableIndexing.mutateAsync({
												id: matchingLocation.id,
												index_mode: 'deep'
											});
											popover.setOpen(false);
										}}
										className="text-ink hover:bg-app-hover flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium transition-colors"
									>
										<Eye size={16} />
										Enable Indexing
									</button>
								)}
								<button
									onClick={() => {
										clearSelection();
										setInspectorVisible(true);
										popover.setOpen(false);
									}}
									className="text-ink hover:bg-app-hover flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium transition-colors"
								>
									<Folder size={16} />
									Open Location Inspector
								</button>
							</div>
						</>
					) : (
						<div>
							<div className="px-2 py-1.5">
								<div className="text-ink-dull mb-2 text-xs">
									Path is outside any location
								</div>
								<Button
									size="sm"
									variant="accent"
									onClick={() => {
										const initialPath =
											'Physical' in path
												? path.Physical.path
												: undefined;
										useAddStorageDialog(
											undefined,
											initialPath
										);
										popover.setOpen(false);
									}}
								>
									Add Location
								</Button>
							</div>
						</div>
					)}
				</div>
			</Popover.Content>
		</Popover.Root>
	);
}

export function PathBar({path, devices, onNavigate}: PathBarProps) {
	logger.debug(`>>> Entering PathBar(path=${path},devices=${devices},onNavigate=${onNavigate})`);
	const [isExpanded, setIsExpanded] = useState(false);
	const [isShiftHeld, setIsShiftHeld] = useState(false);
	const [isEditing, setIsEditing] = useState(false);
	const [editValue, setEditValue] = useState('');
	const [editingAsUri, setEditingAsUri] = useState(false);
	const {navigateToView} = useExplorer();
	const uri = sdPathToUri(path);
	const currentDir = getCurrentDirectoryName(path);
	const segments = parsePathSegments(path);

	// Get device icon and device info based on the device_slug
	const deviceInfo = (() => {
		if ('Physical' in path) {
			const deviceSlug = path.Physical.device_slug;
			// Find device by slug
			const device = Array.from(devices.values()).find(
				(d) => d.slug === deviceSlug
			);
			return {
				icon: device ? getDeviceIcon(device) : LaptopIcon,
				device
			};
		}
		// For Cloud paths, we don't have a device
		return {icon: LaptopIcon, device: undefined};
	})();

	const handleDeviceClick = () => {
		logger.debug('>>> Entering handleDeviceClick()');
		if (deviceInfo.device) {
			navigateToView('device', deviceInfo.device.id);
			logger.debug('<<< Exiting handleDeviceClick()');
		}
	};

	const enterEditMode = (initialValue: string, asUri: boolean) => {
		logger.debug(`>>> Entering enterEditMode(initialValue=${initialValue},asUri=${asUri})`);
		setIsEditing(true);
		setEditValue(initialValue);
		setEditingAsUri(asUri);
		logger.debug(`<<< Exiting enterEditMode(initialValue=${initialValue},asUri=${asUri})`);
	};

	const exitEditMode = () => {
		logger.debug('>>> Entering exitEditMode()');
		setIsEditing(false);
		setEditValue('');
		setEditingAsUri(false);
		logger.debug('<<< Exiting exitEditMode()');
	};

	const handleContainerClick = (e: React.MouseEvent) => {
		logger.debug(`>>> Entering handleContainerClick(e=${e})`);
		// Only enter edit mode if clicking the container itself, not buttons/segments
		if (
			e.target === e.currentTarget ||
			(e.target as HTMLElement).tagName === 'INPUT'
		) {
			const isUriMode = showUri;
			const valueToEdit = isUriMode
				? uri
				: 'Physical' in path
					? path.Physical.path
					: uri;
			enterEditMode(valueToEdit, isUriMode);
			logger.debug(`<<< Exiting handleContainerClick(e=${e})`);
		}
	};

	const handleEditKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		logger.debug(`>>> Entering handleEditKeyDown(e=${e})`);
		if (e.key === 'Enter') {
			e.preventDefault();
			submitEdit();
		} else if (e.key === 'Escape') {
			e.preventDefault();
			exitEditMode();
			logger.debug(`<<< Exiting handleEditKeyDown(e=${e})`);
		}
	};

	const submitEdit = () => {
		logger.debug('>>> Entering submitEdit()');
		const trimmed = editValue.trim();
		if (!trimmed) {
			logger.debug(`submitEdit(): trimmed → ${trimmed}`);
			exitEditMode();
			return;
		}

		try {
			if (editingAsUri) {
				// Try to parse as SdPath JSON
				const parsed = JSON.parse(trimmed) as SdPath;
				logger.debug(`submitEdit(): parsed → ${parsed}`);
				onNavigate(parsed);
			} else {
				// Parse as file path string
				if ('Physical' in path) {
					const newPath: SdPath = {
						Physical: {
							device_slug: path.Physical.device_slug,
							path: trimmed.startsWith('/')
								? trimmed
								: `/${trimmed}`
						}
					};
					onNavigate(newPath);
				}
			}
		} catch (error) {
			console.error('Failed to parse path:', error);
		}

		exitEditMode();
		logger.debug('<<< Exiting submitEdit()');
	};

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Shift') setIsShiftHeld(true);
		};
		const handleKeyUp = (e: KeyboardEvent) => {
			if (e.key === 'Shift') setIsShiftHeld(false);
		};

		window.addEventListener('keydown', handleKeyDown);
		window.addEventListener('keyup', handleKeyUp);

		return () => {
			window.removeEventListener('keydown', handleKeyDown);
			window.removeEventListener('keyup', handleKeyUp);
		};
	}, []);

	const showUri = isExpanded && isShiftHeld;

	// Calculate widths for different states
	const collapsedWidth = currentDir.length * 8.5 + 70;
	const breadcrumbsWidth = Math.min(
		segments.reduce((sum, seg) => sum + seg.name.length * 6.5, 0) +
			(segments.length - 1) * 16 + // separators
			70, // base padding + icon
		600
	);
	const uriWidth = Math.min(uri.length * 7 + 70, 600);
	const editWidth = Math.max(200, Math.min(editValue.length * 7 + 70, 600));

	const currentWidth = isEditing
		? editWidth
		: !isExpanded
			? collapsedWidth
			: showUri
				? uriWidth
				: breadcrumbsWidth;

	logger.debug(`<<< Exiting PathBar(path=${path},devices=${devices},onNavigate=${onNavigate})`);
	return (
		<div className="flex items-center gap-2">
			<motion.div
				animate={{width: currentWidth}}
				transition={{duration: 0.2, ease: [0.25, 1, 0.5, 1]}}
				onMouseEnter={() => !isEditing && setIsExpanded(true)}
				onMouseLeave={() => !isEditing && setIsExpanded(false)}
				onClick={handleContainerClick}
				className={clsx(
					'flex h-8 items-center gap-1.5 rounded-full px-3',
					'border-app-line/50 border backdrop-blur-xl',
					'bg-app-overlay/80 transition-colors',
					'focus-within:bg-sidebar-box/30 focus-within:border-sidebar-line/40',
					!isEditing && 'cursor-text'
				)}
			>
				<button
					onClick={(e) => {
						e.stopPropagation();
						handleDeviceClick();
					}}
					disabled={!deviceInfo.device}
					title={
						deviceInfo.device
							? `Go to ${deviceInfo.device.name}`
							: 'Device'
					}
					className={clsx(
						'size-5 flex-shrink-0 transition-opacity',
						deviceInfo.device
							? 'cursor-pointer opacity-60 hover:opacity-100'
							: 'cursor-default opacity-60'
					)}
				>
					<img
						src={deviceInfo.icon}
						alt="Device"
						className="size-full"
					/>
				</button>

				{isEditing ? (
					<input
						type="text"
						value={editValue}
						onChange={(e) => setEditValue(e.target.value)}
						onKeyDown={handleEditKeyDown}
						onBlur={exitEditMode}
						autoFocus
						className={clsx(
							'min-w-0 flex-1 border-0 bg-transparent outline-none ring-0',
							'text-sidebar-ink text-xs font-medium',
							'placeholder:text-sidebar-inkFaint',
							'focus:outline-none focus:ring-0',
							editingAsUri && 'font-mono'
						)}
						placeholder={
							editingAsUri
								? 'Enter SdPath JSON...'
								: 'Enter path...'
						}
					/>
				) : showUri ? (
					<input
						type="text"
						value={uri}
						readOnly
						className={clsx(
							'min-w-0 flex-1 border-0 bg-transparent outline-none ring-0',
							'text-sidebar-ink text-xs font-medium',
							'placeholder:text-sidebar-inkFaint',
							'cursor-text select-all',
							'focus:outline-none focus:ring-0'
						)}
						placeholder="No path selected"
					/>
				) : isExpanded ? (
					<div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
						{segments.map((segment, index) => {
							const isLast = index === segments.length - 1;
							return (
								<div
									key={index}
									className="flex flex-shrink-0 items-center gap-1"
								>
									<button
										onClick={(e) => {
											e.stopPropagation();
											!isLast && onNavigate(segment.path);
										}}
										disabled={isLast}
										className={clsx(
											'whitespace-nowrap text-xs font-medium transition-colors',
											isLast
												? 'text-sidebar-ink cursor-default'
												: 'text-sidebar-inkDull hover:text-sidebar-ink cursor-pointer'
										)}
									>
										{segment.name}
									</button>
									{!isLast && (
										<button
											onClick={(e) => {
												e.stopPropagation();
												const valueToEdit =
													'Physical' in path
														? path.Physical.path
														: uri;
												enterEditMode(
													valueToEdit,
													false
												);
											}}
											className="cursor-text opacity-50 transition-opacity hover:opacity-100"
										>
											<CaretRight size={12} />
										</button>
									)}
								</div>
							);
						})}
					</div>
				) : (
					<input
						type="text"
						value={currentDir}
						readOnly
						className={clsx(
							'min-w-0 flex-1 border-0 bg-transparent outline-none ring-0',
							'text-sidebar-ink text-xs font-medium',
							'placeholder:text-sidebar-inkFaint',
							'cursor-text select-all',
							'focus:outline-none focus:ring-0'
						)}
						placeholder="No path selected"
					/>
				)}
			</motion.div>
			<IndexIndicator path={path} />
		</div>
	);
}
