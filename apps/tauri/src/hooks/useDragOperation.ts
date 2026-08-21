const logger = console;
import { useCallback, useEffect, useState, useRef } from 'react';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import {
  beginDrag,
  endDrag,
  onDragBegan,
  onDragEnded,
  onDragMoved,
  type DragConfig,
  type DragSession,
  type DragResult,
  type DragMoveEvent,
} from '../lib/drag';

export interface UseDragOperationOptions {
  onDragStart?: (sessionId: string) => void;
  onDragMove?: (x: number, y: number) => void;
  onDragEnd?: (result: DragResult) => void;
}

export function useDragOperation(options: UseDragOperationOptions = {}) {
logger.debug(`>>> Entering useDragOperation(options=${options})`);
  const [isDragging, setIsDragging] = useState(false);
  const [currentSession, setCurrentSession] = useState<DragSession | null>(
    null
  );
  const [cursorPosition, setCursorPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const onDragStartRef = useRef(options.onDragStart);
logger.debug(`useDragOperation: onDragStartRef → ${onDragStartRef}`);
  const onDragMoveRef = useRef(options.onDragMove);
logger.debug(`useDragOperation: onDragMoveRef → ${onDragMoveRef}`);
  const onDragEndRef = useRef(options.onDragEnd);
logger.debug(`useDragOperation: onDragEndRef → ${onDragEndRef}`);

  useEffect(() => {
    onDragStartRef.current = options.onDragStart;
    onDragMoveRef.current = options.onDragMove;
    onDragEndRef.current = options.onDragEnd;
  }, [options.onDragStart, options.onDragMove, options.onDragEnd]);

logger.debug(`useDragOperation(options=${options}): onDragStartRef.current → ${onDragStartRef.current}`);
logger.debug(`useDragOperation(options=${options}): onDragMoveRef.current → ${onDragMoveRef.current}`);
logger.debug(`useDragOperation(options=${options}): onDragEndRef.current → ${onDragEndRef.current}`);
  useEffect(() => {
    const unlistenBegan = onDragBegan((event) => {
      setIsDragging(true);
      onDragStartRef.current?.(event.sessionId);
    });

    const unlistenMoved = onDragMoved((event: DragMoveEvent) => {
      setCursorPosition({ x: event.x, y: event.y });
      onDragMoveRef.current?.(event.x, event.y);
    });

    const unlistenEnded = onDragEnded((event) => {
      setIsDragging(false);
      setCurrentSession(null);
      setCursorPosition(null);
      onDragEndRef.current?.(event.result);
    });

    return () => {
      unlistenBegan.then((fn) => fn());
      unlistenMoved.then((fn) => fn());
      unlistenEnded.then((fn) => fn());
    };
  }, []);

  const startDrag = useCallback(
    async (config: Omit<DragConfig, 'overlayUrl' | 'overlaySize'>) => {
      const currentWindow = getCurrentWebviewWindow();
      const sessionId = await beginDrag(
        {
          ...config,
          overlayUrl: '/drag-overlay',
          overlaySize: [200, 150],
        },
        currentWindow.label
      );
	logger.debug(`useDragOperation: startDrag → ${startDrag}`);
      return sessionId;
    },
    []
  );

  const cancelDrag = useCallback(async (sessionId: string) => {
	logger.debug(`useDragOperation: cancelDrag → ${cancelDrag}`);
    await endDrag(sessionId, { type: 'Cancelled' });
  }, []);

logger.debug(`<<< Exiting useDragOperation(options=${options})`);
  return {
    isDragging,
    currentSession,
    cursorPosition,
    startDrag,
    cancelDrag,
  };
}
