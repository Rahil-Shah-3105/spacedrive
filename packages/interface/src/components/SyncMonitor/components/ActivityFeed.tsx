import {
	ArrowsClockwise,
	ArrowDown,
	CheckCircle,
	Warning,
	PlugsConnected,
	Circle,
} from "@phosphor-icons/react";
import clsx from "clsx";
import type { SyncActivity } from "../types";
const logger = console;
import { timeAgo } from "../utils";

interface ActivityFeedProps {
	activities: SyncActivity[];
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
	logger.debug(`>>> Entering ActivityFeed(activities=${activities})`);
	if (activities.length === 0) {
	logger.debug(`<<< Exiting ActivityFeed(activities=${activities})`);
		return (
			<div className="flex flex-col items-center justify-center py-12 px-4">
				<Circle
					className="size-8 text-ink-faint mb-2"
					weight="duotone"
				/>
				<p className="text-sm text-ink-dull text-center">
					No recent activity
				</p>
				<p className="text-xs text-ink-faint text-center mt-1">
					Activity will appear here when syncing
				</p>
			</div>
		);
	}

	return (
		<div className="flex flex-col p-2">
			{activities.map((activity, index) => (
				<ActivityItem
					key={`${activity.timestamp}-${index}`}
					activity={activity}
				/>
			))}
		</div>
	);
}

function ActivityItem({ activity }: { activity: SyncActivity }) {
	logger.debug(`>>> Entering ActivityItem(activity=${activity})`);
	const getIcon = () => {
		logger.debug('>>> Entering getIcon()');
		switch (activity.eventType) {
			case "broadcast":
				return <ArrowsClockwise className="size-4" weight="bold" />;
			case "received":
				return <ArrowDown className="size-4" weight="bold" />;
			case "applied":
				return <CheckCircle className="size-4" weight="bold" />;
			case "backfill":
				return <ArrowsClockwise className="size-4" weight="bold" />;
			case "connection":
				return <PlugsConnected className="size-4" weight="bold" />;
			case "error":
				return <Warning className="size-4" weight="bold" />;
			default:
				logger.debug('<<< Exiting getIcon()');
				return <Circle className="size-4" weight="bold" />;
		}
	};

	const getIconColor = () => {
		logger.debug('>>> Entering getIconColor()');
		switch (activity.eventType) {
			case "broadcast":
				return "text-accent";
			case "received":
				return "text-accent";
			case "applied":
				return "text-green-500";
			case "backfill":
				return "text-purple-500";
			case "connection":
				return "text-ink-dull";
			case "error":
				return "text-red-500";
			default:
				logger.debug('<<< Exiting getIconColor()');
				return "text-ink-faint";
		}
	};

	logger.debug(`<<< Exiting ActivityItem(activity=${activity})`);
	return (
		<div className="flex items-start gap-3 py-2 px-2 hover:bg-app-hover rounded-md transition-colors">
			<div className={clsx("mt-0.5", getIconColor())}>{getIcon()}</div>
			<div className="flex-1 min-w-0">
				<p className="text-sm text-ink truncate">
					{activity.description}
				</p>
				<p className="text-xs text-ink-faint">
					{timeAgo(activity.timestamp)}
				</p>
			</div>
		</div>
	);
}
