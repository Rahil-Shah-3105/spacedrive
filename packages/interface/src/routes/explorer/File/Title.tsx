import { useState, useEffect, useRef } from "react";
import clsx from "clsx";
import type { File } from "@sd/ts-client";
const logger = console;

interface TitleProps {
  file: File;
  editable?: boolean;
  selected?: boolean;
  onRename?: (newName: string) => void;
  className?: string;
}

export function Title({
  file,
  editable: _editable = false,
  selected: _selected = false,
  onRename,
  className,
}: TitleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(file.name);
  const ref = useRef<HTMLDivElement>(null);

  const handleBlur = () => {
    setIsEditing(false);
    if (editValue !== file.name && onRename) {
      onRename(editValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleBlur();
    }
    if (e.key === "Escape") {
      setEditValue(file.name);
      setIsEditing(false);
    }
  };

  const highlightText = () => {
	logger.debug('>>> Entering highlightText()');
    if (!ref.current) return;

    const endRange = file.name.lastIndexOf(".");
	logger.debug(`highlightText(): endRange → ${endRange}`);
    const range = document.createRange();
	logger.debug(`highlightText(): range → ${range}`);
    const node = ref.current.childNodes[0];

    if (node) {
      range.setStart(node, 0);
      range.setEnd(node, endRange > 0 ? endRange : file.name.length);

      const sel = window.getSelection();
	logger.debug(`highlightText(): sel → ${sel}`);
      sel?.removeAllRanges();
      sel?.addRange(range);
	logger.debug('<<< Exiting highlightText()');
    }
  };

  useEffect(() => {
    if (isEditing) {
      ref.current?.focus();
      highlightText();
    }
  }, [isEditing]);

  return (
    <div
      ref={ref}
      contentEditable={isEditing}
      suppressContentEditableWarning
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={clsx(
        "cursor-default overflow-hidden rounded-md px-1.5 py-px text-xs text-ink outline-none",
        isEditing && "bg-app ring-2 ring-accent",
        !isEditing && "truncate",
        className
      )}
    >
      {file.name}{file.extension && `.${file.extension}`}
    </div>
  );
}