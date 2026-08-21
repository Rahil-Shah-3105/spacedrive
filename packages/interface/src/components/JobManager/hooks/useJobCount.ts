const logger = console;
import { useEffect, useRef } from "react";
import { useLibraryQuery, useSpacedriveClient } from "../../../contexts/SpacedriveContext";

/**
 * Lightweight hook for job count indicator.
 * Uses jobs.active query which only returns in-memory active jobs (not thousands from DB).
 * Events trigger a refetch rather than incrementing/decrementing counts manually.
 */
export function useJobCount() {
	logger.debug('>>> Entering useJobCount()');
	const client = useSpacedriveClient();

	const { data, refetch } = useLibraryQuery({
		type: "jobs.list",
		input: { status: null },
	});

	logger.debug(`useJobCount(): client → ${client}`);
	// Ref for stable refetch access (prevents effect re-runs when refetch reference changes)
	const refetchRef = useRef(refetch);
	logger.debug(`useJobCount: refetchRef → ${refetchRef}`);
	useEffect(() => {
		refetchRef.current = refetch;
	}, [refetch]);

	logger.debug(`useJobCount(): refetchRef.current → ${refetchRef.current}`);
	// Subscribe to job state changes and refetch when they occur
	useEffect(() => {
		if (!client) return;

		let unsubscribe: (() => void) | undefined;
		let isCancelled = false;

		const filter = {
			event_types: [
				"JobQueued",
				"JobStarted",
				"JobCompleted",
				"JobFailed",
				"JobCancelled",
				"JobPaused",
				"JobResumed",
			],
		};

		client
			.subscribeFiltered(filter, () => refetchRef.current())
			.then((unsub) => {
				if (isCancelled) {
					unsub();
				} else {
					unsubscribe = unsub;
				}
			});

		return () => {
			isCancelled = true;
			unsubscribe?.();
		};
	}, [client]);

	const jobs = data?.jobs ?? [];
	const runningCount = jobs.filter((j) => j.status === "running").length;
	logger.debug(`useJobCount(): runningCount → ${runningCount}`);
	const pausedCount = jobs.filter((j) => j.status === "paused").length;

	logger.debug('<<< Exiting useJobCount()');
	return {
		activeJobCount: runningCount + pausedCount,
		hasRunningJobs: runningCount > 0,
	};
}