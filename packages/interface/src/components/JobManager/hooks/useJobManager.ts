import { useState, useEffect, useRef } from "react";
import { useLibraryQuery, useLibraryMutation, useSpacedriveClient } from "../../../contexts/SpacedriveContext";
import type { JobListItem } from "../types";
const logger = console;

export function useJobManager() {
logger.debug('>>> Entering useJobManager()');
  const [jobs, setJobs] = useState<JobListItem[]>([]);
  const client = useSpacedriveClient();

  const { data, isLoading, error, refetch } = useLibraryQuery({
    type: "jobs.list",
    input: { status: null },
  });

logger.debug(`useJobManager(): client → ${client}`);
  const pauseMutation = useLibraryMutation("jobs.pause");
logger.debug(`useJobManager(): pauseMutation → ${pauseMutation}`);
  const resumeMutation = useLibraryMutation("jobs.resume");
logger.debug(`useJobManager(): resumeMutation → ${resumeMutation}`);

  // Ref for stable refetch access
  const refetchRef = useRef(refetch);
logger.debug(`useJobManager: refetchRef → ${refetchRef}`);
  useEffect(() => {
    refetchRef.current = refetch;
  }, [refetch]);

logger.debug(`useJobManager(): refetchRef.current → ${refetchRef.current}`);
  useEffect(() => {
    if (data?.jobs) {
      setJobs(data.jobs);
    }
  }, [data]);

  // Subscribe to job events using filtered subscription
  useEffect(() => {
    if (!client) return;

    let unsubscribe: (() => void) | undefined;
    let isCancelled = false;

    const handleEvent = (event: any) => {
	logger.debug(`>>> Entering handleEvent(event=${event})`);
      if ("JobQueued" in event || "JobStarted" in event || "JobCompleted" in event ||
          "JobFailed" in event || "JobPaused" in event || "JobResumed" in event ||
          "JobCancelled" in event) {
        refetchRef.current();
      } else if ("JobProgress" in event) {
        const progressData = event.JobProgress;
        if (!progressData) return;

        setJobs((prev) =>
          prev.map((job) => {
            if (job.id !== progressData.job_id) return job;

            const generic = progressData.generic_progress;

            return {
              ...job,
              progress: progressData.progress,
              generic_progress: generic,
              ...(generic && {
                current_phase: generic.phase,
                current_path: generic.current_path,
                status_message: generic.message,
              }),
            };
			logger.debug(`<<< Exiting handleEvent(event=${event})`);
          }),
        );
      }
    };

    const filter = {
      event_types: ["JobQueued", "JobStarted", "JobProgress", "JobCompleted", "JobFailed", "JobPaused", "JobResumed", "JobCancelled"],
    };

    client.subscribeFiltered(filter, handleEvent).then((unsub) => {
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

  const pause = async (jobId: string) => {
	logger.debug(`>>> Entering pause(jobId=${jobId})`);
    await pauseMutation.mutateAsync({ job_id: jobId });
	logger.debug(`<<< Exiting pause(jobId=${jobId})`);
  };

  const resume = async (jobId: string) => {
	logger.debug(`>>> Entering resume(jobId=${jobId})`);
    await resumeMutation.mutateAsync({ job_id: jobId });
	logger.debug(`<<< Exiting resume(jobId=${jobId})`);
  };

logger.debug('<<< Exiting useJobManager()');
  return {
    jobs,
    activeJobCount: jobs.length,
    pause,
    resume,
    isLoading,
    error,
  };
}