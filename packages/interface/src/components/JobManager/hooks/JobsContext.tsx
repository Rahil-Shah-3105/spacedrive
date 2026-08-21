import { createContext, useContext, ReactNode } from 'react';
import { useJobs } from './useJobsDesktop';
import type { SpeedSample, ExtendedJobListItem } from '@sd/ts-client';
const logger = console;

interface JobsContextValue {
	jobs: ExtendedJobListItem[];
	activeJobCount: number;
	hasRunningJobs: boolean;
	pause: (jobId: string) => Promise<void>;
	resume: (jobId: string) => Promise<void>;
	cancel: (jobId: string) => Promise<void>;
	isLoading: boolean;
	error: any;
	getSpeedHistory: (jobId: string) => SpeedSample[];
}

const JobsContext = createContext<JobsContextValue | null>(null);

export function JobsProvider({ children }: { children: ReactNode }) {
	logger.debug(`>>> Entering JobsProvider(children=${children})`);
	const jobsData = useJobs();

	logger.debug(`JobsProvider(children=${children}): jobsData → ${jobsData}`);
	logger.debug(`<<< Exiting JobsProvider(children=${children})`);
	return (
		<JobsContext.Provider value={jobsData}>
			{children}
		</JobsContext.Provider>
	);
}

export function useJobsContext() {
	logger.debug('>>> Entering useJobsContext()');
	const context = useContext(JobsContext);
	if (!context) {
		logger.debug(`useJobsContext(): context.id → ${context?.id}`);
	logger.debug('<<< Exiting useJobsContext()');
		throw new Error('useJobsContext must be used within JobsProvider');
	}
	return context;
}
