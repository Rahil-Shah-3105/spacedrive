#!/usr/bin/env python3
"""
Chrome Bookmarks adapter for Spacedrive.

Reads the Chromium Bookmarks JSON file (works with Chrome, Arc, Brave, Edge).
Emits folders and bookmarks as JSONL operations.

Full sync every time (file is small, no cursor needed).
"""

import json
import sys
import os
from datetime import datetime, timezone
import logging
logger = logging.getLogger(__name__)


def log(level: str, message: str):
    logger.debug(">>> Entering log(level=%s,message=%s)", level, message)
    print(json.dumps({"log": level, "message": message}), flush=True)
    logger.debug("<<< Exiting log(level=%s,message=%s)", level, message)


def emit(operation: dict):
    logger.debug(">>> Entering emit(operation=%s)", operation)
    print(json.dumps(operation), flush=True)
    logger.debug("<<< Exiting emit(operation=%s)", operation)


def chromium_time_to_iso(timestamp_str: str) -> str:
    """Convert Chromium timestamp (microseconds since 1601-01-01) to ISO 8601."""
    logger.debug(">>> Entering chromium_time_to_iso(timestamp_str=%s)", timestamp_str)
    try:
        ts = int(timestamp_str)
        logger.debug("chromium_time_to_iso(timestamp_str=%s): ts → %s", timestamp_str, ts)
        if ts == 0:
            return ""
        # Chromium epoch: 1601-01-01 00:00:00 UTC
        # Unix epoch offset: 11644473600 seconds
        unix_seconds = (ts / 1_000_000) - 11644473600
        logger.debug("chromium_time_to_iso(timestamp_str=%s): unix_seconds → %s", timestamp_str, unix_seconds)
        if unix_seconds < 0:
            return ""
        dt = datetime.fromtimestamp(unix_seconds, tz=timezone.utc)
        return dt.isoformat()
    except (ValueError, OSError):
        logger.error("Exception in chromium_time_to_iso(timestamp_str=%s)", timestamp_str, exc_info=True)
        logger.debug("<<< Exiting chromium_time_to_iso(timestamp_str=%s)", timestamp_str)
        return ""


def process_node(node: dict, path: str = ""):
    """Recursively process a bookmark tree node."""
    logger.debug(">>> Entering process_node(node=%s,path=%s)", node, path)
    node_type = node.get("type", "")
    logger.debug("process_node(node=%s,path=%s): node_type → %s", node, path, node_type)
    name = node.get("name", "")
    logger.debug("process_node(node=%s,path=%s): name → %s", node, path, name)

    if node_type == "folder":
        folder_path = f"{path}/{name}" if path else name
        logger.debug("process_node(node=%s,path=%s): folder_path → %s", node, path, folder_path)
        folder_id = node.get("guid", node.get("id", name))
        logger.debug("process_node(node=%s,path=%s): folder_id → %s", node, path, folder_id)

        emit({
            "upsert": "folder",
            "external_id": folder_id,
            "fields": {
                "name": name,
                "path": folder_path,
            }
        })

        for child in node.get("children", []):
            process_node(child, folder_path)

            logger.debug("process_node(node=%s,path=%s): url → %s", node, path, url)
    elif node_type == "url":
        bookmark_id = node.get("guid", node.get("id", ""))
        logger.debug("process_node(node=%s,path=%s): bookmark_id → %s", node, path, bookmark_id)
        url = node.get("url", "")
        logger.info("process_node(node=%s,path=%s): url → %s", node, path, url)
        title = name or url
        logger.debug("process_node(node=%s,path=%s): title → %s", node, path, title)
        date_added = chromium_time_to_iso(node.get("date_added", "0"))
        logger.debug("process_node(node=%s,path=%s): date_added → %s", node, path, date_added)
        folder_id = None

        # Find parent folder ID from path
        if path:
            # The folder_id for belongs_to linking
            pass

        emit({
            "upsert": "bookmark",
            "external_id": bookmark_id,
            "fields": {
                "title": title,
                "url": url,
                "date_added": date_added,
                "folder_path": path or "Uncategorized",
            }
        })
        logger.debug("<<< Exiting process_node(node=%s,path=%s)", node, path)


def main():
    logger.debug(">>> Entering main()")
    try:
        input_data = json.loads(sys.stdin.read())
        logger.debug("main(): input_data → %s", input_data)
    except json.JSONDecodeError as e:
        log("error", f"Invalid input JSON: {e}")
        sys.exit(2)

        logger.debug("main(): bookmarks_path → %s", bookmarks_path)
    config = input_data.get("config", {})
    logger.info("main(): config → %s", config)
    logger.debug("main(): config → %s", config)
    bookmarks_path = config.get("bookmarks_path", "")

    if not bookmarks_path:
        log("error", "Missing required config: bookmarks_path")
        sys.exit(2)

    bookmarks_path = os.path.expanduser(bookmarks_path)

    if not os.path.exists(bookmarks_path):
        log("error", f"Bookmarks file not found: {bookmarks_path}")
        sys.exit(2)

    try:
        with open(bookmarks_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            logger.debug("main(): data → %s", data)
    except Exception as e:
        log("error", f"Failed to read bookmarks file: {e}")
        sys.exit(2)

    roots = data.get("roots", {})
    logger.debug("main(): roots → %s", roots)
    total = 0
    logger.debug("main(): total → %s", total)

    for root_name, root_node in roots.items():
        if isinstance(root_node, dict) and root_node.get("type") == "folder":
            process_node(root_node)
            logger.debug("<<< Exiting main()")

    # Count what we emitted (approximate from the file)
    def count_bookmarks(node):
        logger.debug(">>> Entering count_bookmarks(node=%s)", node)
        c = 0
        if node.get("type") == "url":
            c = 1
        for child in node.get("children", []):
            c += count_bookmarks(child)
        logger.debug("<<< Exiting count_bookmarks(node=%s)", node)
        return c

    for root_node in roots.values():
        if isinstance(root_node, dict):
            total += count_bookmarks(root_node)

    log("info", f"Synced {total} bookmarks")


if __name__ == "__main__":
    main()
