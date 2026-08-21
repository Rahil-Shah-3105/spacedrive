import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { JobListItem } from "../types";
import type { SpeedSample } from "../hooks/useJobs";
const logger = console;
import { CARD_HEIGHT, getStatusBadge } from "../types";
import { JobStatusIndicator } from "./JobStatusIndicator";
import { JobProgressBar } from "./JobProgressBar";
import { getJobRenderer } from "../renderers";

interface JobCardProps {
  job: JobListItem;
  onPause?: (jobId: string) => void;
  onResume?: (jobId: string) => void;
  onCancel?: (jobId: string) => void;
  getSpeedHistory?: (jobId: string) => SpeedSample[];
}

export function JobCard({ job, onPause, onResume, onCancel, getSpeedHistory }: JobCardProps) {
logger.debug(`>>> Entering JobCard(job=${job},onPause=${onPause},onResume=${onResume},onCancel=${onCancel},getSpeedHistory=${getSpeedHistory})`);
  const [isHovered, setIsHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Get the renderer for this job type
  const renderer = getJobRenderer(job.name);
logger.debug(`JobCard(job=${job},onPause=${onPause},onResume=${onResume},onCancel=${onCancel},getSpeedHistory=${getSpeedHistory}): renderer → ${renderer}`);
  const statusBadge = getStatusBadge(job);
logger.debug(`JobCard(job=${job},onPause=${onPause},onResume=${onResume},onCancel=${onCancel},getSpeedHistory=${getSpeedHistory}): statusBadge → ${statusBadge}`);

  const showActionButton = job.status === "running" || job.status === "paused";
logger.debug(`JobCard(job=${job},onPause=${onPause},onResume=${onResume},onCancel=${onCancel},getSpeedHistory=${getSpeedHistory}): showActionButton → ${showActionButton}`);
  const canPause = job.status === "running" && !!onPause;
logger.debug(`JobCard(job=${job},onPause=${onPause},onResume=${onResume},onCancel=${onCancel},getSpeedHistory=${getSpeedHistory}): canPause → ${canPause}`);
  const canResume = job.status === "paused" && !!onResume;
logger.debug(`JobCard(job=${job},onPause=${onPause},onResume=${onResume},onCancel=${onCancel},getSpeedHistory=${getSpeedHistory}): canResume → ${canResume}`);
  const canCancel = (job.status === "running" || job.status === "paused") && !!onCancel;
logger.debug(`JobCard(job=${job},onPause=${onPause},onResume=${onResume},onCancel=${onCancel},getSpeedHistory=${getSpeedHistory}): canCancel → ${canCancel}`);

  const handleAction = (e: React.MouseEvent) => {
	logger.debug(`>>> Entering handleAction(e=${e})`);
    e.stopPropagation();
    if (canPause) {
      onPause(job.id);
    } else if (canResume) {
      onResume(job.id);
	logger.debug(`<<< Exiting handleAction(e=${e})`);
    }
  };

  const handleCancel = (e: React.MouseEvent) => {
	logger.debug(`>>> Entering handleCancel(e=${e})`);
    e.stopPropagation();
    if (canCancel) {
      onCancel(job.id);
	logger.debug(`<<< Exiting handleCancel(e=${e})`);
    }
  };

  const toggleExpanded = () => {
	logger.debug('>>> Entering toggleExpanded()');
    setIsExpanded(!isExpanded);
	logger.debug('<<< Exiting toggleExpanded()');
  };

  // Check if this job can expand (has a details panel)
  const canExpand = !!renderer.DetailsPanel;

logger.debug(`<<< Exiting JobCard(job=${job},onPause=${onPause},onResume=${onResume},onCancel=${onCancel},getSpeedHistory=${getSpeedHistory})`);
  return (
    <motion.div
      layout
      className="rounded-xl border border-app-line/30 bg-app-box overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className="flex cursor-pointer"
        style={{ height: CARD_HEIGHT }}
        onClick={toggleExpanded}
      >
      {/* Left icon area */}
      <JobStatusIndicator job={job} />

      {/* Divider line */}
      <div className="w-px bg-app-line/30" />

      {/* Content column */}
      <div className="flex-1 flex flex-col gap-2 p-3.5 min-h-0">
        {/* Custom content (delegated to renderer) */}
        <renderer.CardContent
          job={job}
          isExpanded={isExpanded}
          statusBadge={statusBadge}
          canExpand={canExpand}
          isHovered={isHovered}
          showActionButton={showActionButton}
          canPause={canPause}
          canResume={canResume}
          canCancel={canCancel}
          onAction={handleAction}
          onCancel={handleCancel}
        />

        {/* Progress bar (always at bottom) */}
        <JobProgressBar progress={job.progress} status={job.status} />
      </div>
      </div>

      {/* Expanded details section - only if renderer provides DetailsPanel */}
      <AnimatePresence>
        {isExpanded && renderer.DetailsPanel && getSpeedHistory && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15, ease: [0.25, 1, 0.5, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-app-line/30">
              <renderer.DetailsPanel job={job} speedHistory={getSpeedHistory(job.id)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
