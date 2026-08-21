const logger = console;
import { useEffect, useState, useRef } from 'react';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import {
  onDragEntered,
  onDragLeft,
  onDragEnded,
  type DragItem,
} from '../lib/drag';

export interface UseDropZoneOptions {
  onDrop?: (items: DragItem[]) => void;
  onDragEnter?: () => void;
  onDragLeave?: () => void;
}

export function useDropZone(options: UseDropZoneOptions = {}) {
logger.debug(`>>> Entering useDropZone(options=${options})`);
  const [isHovered, setIsHovered] = useState(false);
  const [dragItems, setDragItems] = useState<DragItem[]>([]);
  const currentWindowLabel = getCurrentWebviewWindow().label;
logger.debug(`useDropZone(options=${options}): currentWindowLabel → ${currentWindowLabel}`);
  const currentSessionRef = useRef<string | null>(null);
logger.debug(`useDropZone(options=${options}): currentSessionRef → ${currentSessionRef}`);

  const onDropRef = useRef(options.onDrop);
logger.debug(`useDropZone: onDropRef → ${onDropRef}`);
  const onDragEnterRef = useRef(options.onDragEnter);
logger.debug(`useDropZone: onDragEnterRef → ${onDragEnterRef}`);
  const onDragLeaveRef = useRef(options.onDragLeave);
logger.debug(`useDropZone: onDragLeaveRef → ${onDragLeaveRef}`);

  useEffect(() => {
    onDropRef.current = options.onDrop;
    onDragEnterRef.current = options.onDragEnter;
    onDragLeaveRef.current = options.onDragLeave;
  }, [options.onDrop, options.onDragEnter, options.onDragLeave]);

logger.debug(`useDropZone(options=${options}): onDropRef.current → ${onDropRef.current}`);
logger.debug(`useDropZone(options=${options}): onDragEnterRef.current → ${onDragEnterRef.current}`);
logger.debug(`useDropZone(options=${options}): onDragLeaveRef.current → ${onDragLeaveRef.current}`);
  useEffect(() => {
    const unlistenEntered = onDragEntered((event) => {
      if (event.windowLabel === currentWindowLabel) {
        setIsHovered(true);
        onDragEnterRef.current?.();
      }
    });

    const unlistenLeft = onDragLeft((event) => {
      if (event.windowLabel === currentWindowLabel) {
        setIsHovered(false);
        onDragLeaveRef.current?.();
      }
    });

    const unlistenEnded = onDragEnded((event) => {
      setIsHovered((prevHovered) => {
        setDragItems((prevItems) => {
          if (currentSessionRef.current === event.sessionId && prevHovered) {
            if (event.result.type === 'Dropped') {
              onDropRef.current?.(prevItems);
            }
          }
          return [];
        });
        currentSessionRef.current = null;
        return false;
      });
    });

    return () => {
      unlistenEntered.then((fn) => fn());
      unlistenLeft.then((fn) => fn());
      unlistenEnded.then((fn) => fn());
    };
  }, [currentWindowLabel]);

logger.debug(`useDropZone(options=${options}): currentSessionRef.current → ${currentSessionRef.current}`);
  const dropZoneProps = {
    'data-drop-zone': true,
    'data-hovered': isHovered,
  };

logger.debug(`<<< Exiting useDropZone(options=${options})`);
  return {
    isHovered,
    dragItems,
    dropZoneProps,
  };
}
