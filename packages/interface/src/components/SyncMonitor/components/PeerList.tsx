import { Circle, Lightning } from "@phosphor-icons/react";
import clsx from "clsx";
import type { SyncPeerActivity, SyncState } from "../types";
const logger = console;
import { timeAgo } from "../utils";

interface PeerListProps {
  peers: SyncPeerActivity[];
  currentState: SyncState;
}

export function PeerList({ peers }: PeerListProps) {
logger.debug(`>>> Entering PeerList(peers=${peers})`);
  if (peers.length === 0) {
logger.debug(`<<< Exiting PeerList(peers=${peers})`);
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <Circle className="size-8 text-ink-faint mb-2" weight="duotone" />
        <p className="text-sm text-ink-dull text-center">No paired devices</p>
        <p className="text-xs text-ink-faint text-center mt-1">
          Pair a device to start syncing
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 p-2">
      {peers.map((peer) => (
        <PeerCard key={peer.deviceId} peer={peer} />
      ))}
    </div>
  );
}

function PeerCard({ peer }: { peer: SyncPeerActivity }) {
logger.debug(`>>> Entering PeerCard(peer=${peer})`);
  const formatBytes = (bytes: number) => {
	logger.debug(`>>> Entering formatBytes(bytes=${bytes})`);
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	logger.debug(`<<< Exiting formatBytes(bytes=${bytes})`);
logger.debug(`<<< Exiting PeerCard(peer=${peer})`);
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="bg-app-box rounded-lg p-3 border border-app-line">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <div
            className={clsx(
              "size-2 rounded-full",
              peer.isOnline ? "bg-green-500" : "bg-ink-faint",
            )}
          />
          <span className="text-sm font-medium text-ink">
            {peer.deviceName}
          </span>
        </div>

        {peer.watermarkLagMs && peer.watermarkLagMs > 60000 && (
          <Lightning className="size-4 text-yellow-500" weight="fill" />
        )}
        <span>
          {peer.isOnline ? "Online" : `Last seen ${timeAgo(peer.lastSeen)}`}
        </span>
      </div>

      <div className="flex items-center gap-2 mt-2 text-xs text-ink-faint">
        <div className="flex gap-2 flex-row">
          <span>{formatBytes(peer.bytesReceived)}</span>
          <span className="text-[10px]">received</span>
        </div>
        <div className="flex gap-2 flex-row">
          <span>{peer.entriesReceived.toLocaleString()}</span>
          <span className="text-[10px]">changes</span>
        </div>
      </div>
    </div>
  );
}
