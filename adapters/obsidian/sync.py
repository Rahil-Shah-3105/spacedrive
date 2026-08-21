#!/usr/bin/env python3
"""
Obsidian/Markdown vault adapter for Spacedrive.

Recursively scans a directory for .md files, extracts YAML frontmatter
and body text, and emits notes. Detects [[wikilinks]] between notes and
creates many_to_many links.

Incremental sync via file modification time cursor.
"""

import json
import sys
import os
import re
import fnmatch
import hashlib
from datetime import datetime, timezone
import logging
logger = logging.getLogger(__name__)


def log(level: str, message: str):
    logger.debug(">>> Entering log(level=%s,message=%s)", level, message)
    print(json.dumps({"log": level, "message": message}), flush=True)
    logger.debug("<<< Exiting log(level=%s,message=%s)", level, message)


def normalize_date(value: str, fallback: str) -> str:
    """Try to parse an arbitrary date string into UTC ISO 8601.

    Handles common frontmatter formats:
      - 2025-01-15T10:30:00Z
      - 2025-01-15T10:30:00+05:00
      - 2025-01-15T10:30:00
      - 2025-01-15 10:30:00
      - 2025-01-15

    Falls back to *fallback* (which should already be UTC ISO 8601) if parsing
    fails, so we never store unparseable user strings.
    """
    logger.debug(">>> Entering normalize_date(value=%s,fallback=%s)", value, fallback)
    if not value:
        return fallback
    s = str(value).strip()
    # Try datetime.fromisoformat (Python 3.11+ accepts Z, earlier versions don't)
    for candidate in (s, s.replace("Z", "+00:00")):
        try:
            dt = datetime.fromisoformat(candidate)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.astimezone(timezone.utc).isoformat()
        except (ValueError, TypeError):
            logger.error("Exception in normalize_date(value=%s,fallback=%s)", value, fallback, exc_info=True)
            continue
    # Try date-only: YYYY-MM-DD
    try:
        dt = datetime.strptime(s[:10], "%Y-%m-%d").replace(tzinfo=timezone.utc)
        return dt.isoformat()
    except (ValueError, TypeError):
        pass
    logger.debug("<<< Exiting normalize_date(value=%s,fallback=%s)", value, fallback)
    return fallback


def emit(operation: dict):
    logger.debug(">>> Entering emit(operation=%s)", operation)
    print(json.dumps(operation), flush=True)
    logger.debug("<<< Exiting emit(operation=%s)", operation)


def parse_frontmatter(content: str):
    """Extract YAML frontmatter and body from markdown content."""
    logger.debug(">>> Entering parse_frontmatter(content=%s)", content)
    frontmatter = {}
    logger.debug("parse_frontmatter(content=%s): frontmatter → %s", content, frontmatter)
    body = content
    logger.debug("parse_frontmatter(content=%s): body → %s", content, body)

    if content.startswith("---"):
        parts = content.split("---", 2)
        logger.debug("parse_frontmatter(content=%s): parts → %s", content, parts)
        if len(parts) >= 3:
            yaml_str = parts[1].strip()
            logger.debug("parse_frontmatter(content=%s): yaml_str → %s", content, yaml_str)
            body = parts[2].strip()

            # Simple YAML key: value parser (no dependency on pyyaml)
            for line in yaml_str.split("\n"):
                line = line.strip()
                logger.debug("parse_frontmatter(content=%s): line → %s", content, line)
                if ":" in line and not line.startswith("#"):
                    key, _, value = line.partition(":")
                    logger.warning("parse_frontmatter(content=%s): key → %s", content, key)
                    key = key.strip()
                    logger.debug("parse_frontmatter(content=%s): key → %s", content, key)
                    value = value.strip()
                    logger.debug("parse_frontmatter(content=%s): value → %s", content, value)
                    # Handle lists
                    if value.startswith("[") and value.endswith("]"):
                        items = [
                            v.strip().strip("'\"")
                            for v in value[1:-1].split(",")
                            if v.strip()
                        ]
                        frontmatter[key] = items
                    elif value.startswith("'") or value.startswith('"'):
                        frontmatter[key] = value.strip("'\"")
                    else:
                        frontmatter[key] = value

    logger.debug("<<< Exiting parse_frontmatter(content=%s)", content)
    return frontmatter, body


def extract_wikilinks(body: str) -> list:
    """Extract [[wikilink]] targets from markdown body."""
    logger.debug(">>> Entering extract_wikilinks(body=%s)", body)
    # Match [[Page Name]] and [[Page Name|Display Text]]
    pattern = r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]"
    logger.debug("extract_wikilinks(body=%s): pattern → %s", body, pattern)
    matches = re.findall(pattern, body)
    logger.debug("extract_wikilinks(body=%s): matches → %s", body, matches)
    # Normalize: strip whitespace, convert to lowercase for matching
    logger.debug("<<< Exiting extract_wikilinks(body=%s)", body)
    return list(set(m.strip() for m in matches))


def file_id(path: str, vault_root: str) -> str:
    """Generate a stable ID from the relative path."""
    logger.debug(">>> Entering file_id(path=%s,vault_root=%s)", path, vault_root)
    rel = os.path.relpath(path, vault_root)
    logger.debug("file_id(path=%s,vault_root=%s): rel → %s", path, vault_root, rel)
    logger.debug("<<< Exiting file_id(path=%s,vault_root=%s)", path, vault_root)
    return hashlib.sha256(rel.encode("utf-8")).hexdigest()[:16]


def should_exclude(rel_path: str, patterns: list) -> bool:
    """Check if a relative path matches any exclude pattern."""
    logger.debug(">>> Entering should_exclude(rel_path=%s,patterns=%s)", rel_path, patterns)
    parts = rel_path.split(os.sep)
    logger.debug("should_exclude(rel_path=%s,patterns=%s): parts → %s", rel_path, patterns, parts)
    for pattern in patterns:
        pattern = pattern.strip()
        logger.debug("should_exclude(rel_path=%s,patterns=%s): pattern → %s", rel_path, patterns, pattern)
        if not pattern:
            continue
        # Match against directory components and filename
        for part in parts:
            if fnmatch.fnmatch(part, pattern):
                return True
        if fnmatch.fnmatch(rel_path, pattern):
            return True
    logger.debug("<<< Exiting should_exclude(rel_path=%s,patterns=%s)", rel_path, patterns)
    return False


def main():
    logger.debug(">>> Entering main()")
    try:
        input_data = json.loads(sys.stdin.read())
        logger.debug("main(): input_data → %s", input_data)
    except json.JSONDecodeError as e:
        log("error", f"Invalid input JSON: {e}")
        sys.exit(2)

        logger.debug("main(): cursor → %s", cursor)
    config = input_data.get("config", {})
    logger.info("main(): config → %s", config)
    logger.debug("main(): config → %s", config)
    cursor = input_data.get("cursor")

    vault_path = config.get("vault_path", "")
    logger.debug("main(): vault_path → %s", vault_path)
    if not vault_path:
        log("error", "Missing required config: vault_path")
        sys.exit(2)

    vault_path = os.path.expanduser(vault_path)
    if not os.path.isdir(vault_path):
        log("error", f"Vault directory not found: {vault_path}")
        sys.exit(2)

    # Parse exclude patterns
    exclude_str = config.get("exclude_patterns", "")
    logger.debug("main(): exclude_str → %s", exclude_str)
    exclude_patterns = [p.strip() for p in exclude_str.split(",") if p.strip()] if exclude_str else []
    logger.debug("main(): exclude_patterns → %s", exclude_patterns)
    # Always exclude hidden dirs
    exclude_patterns.extend([".obsidian", ".git", ".trash", "node_modules"])

    # Parse cursor (last sync timestamp as float)
    last_sync = float(cursor) if cursor else 0
    logger.debug("main(): last_sync → %s", last_sync)

    # Collect all markdown files
    md_files = []
    logger.debug("main(): md_files → %s", md_files)
    for root, dirs, files in os.walk(vault_path):
        # Skip excluded directories
        dirs[:] = [d for d in dirs if not should_exclude(d, exclude_patterns)]

        for fname in files:
            if not fname.endswith(".md"):
                continue

            full_path = os.path.join(root, fname)
            logger.debug("main(): full_path → %s", full_path)
            rel_path = os.path.relpath(full_path, vault_path)
            logger.debug("main(): rel_path → %s", rel_path)

            if should_exclude(rel_path, exclude_patterns):
                continue

            mtime = os.path.getmtime(full_path)
            logger.debug("main(): mtime → %s", mtime)

            # For incremental sync, only process modified files
            if last_sync > 0 and mtime <= last_sync:
                continue

            md_files.append((full_path, rel_path, mtime))

    log("info", f"Found {len(md_files)} markdown files to process")

    # First pass: emit all notes
    note_links = {}  # note_id -> [wikilink_targets]
    logger.debug("main(): note_links → %s", note_links)
    title_to_id = {}  # lowercase title -> note_id (for link resolution)
    logger.debug("main(): title_to_id → %s", title_to_id)
    max_mtime = last_sync
    logger.debug("main(): max_mtime → %s", max_mtime)
    count = 0
    logger.debug("main(): count → %s", count)

    for full_path, rel_path, mtime in md_files:
        try:
            with open(full_path, "r", encoding="utf-8", errors="replace") as f:
                content = f.read()
                logger.debug("main(): content → %s", content)
        except Exception as e:
            log("warn", f"Failed to read {rel_path}: {e}")
            continue

        frontmatter, body = parse_frontmatter(content)

        # Derive title from filename (without .md)
        title = os.path.splitext(os.path.basename(full_path))[0]
        logger.debug("main(): title → %s", title)

        # Extract metadata
        tags_raw = frontmatter.get("tags", [])
        logger.debug("main(): tags_raw → %s", tags_raw)
        if isinstance(tags_raw, list):
            tags = ", ".join(str(t) for t in tags_raw)
            logger.debug("main(): tags → %s", tags)
        else:
            tags = str(tags_raw)

        # Also extract #tags from body
        body_tags = re.findall(r"(?:^|\s)#([a-zA-Z][a-zA-Z0-9_/-]*)", body)
        logger.debug("main(): body_tags → %s", body_tags)
        if body_tags:
            all_tags = set(t.strip() for t in tags.split(",") if t.strip())
            logger.debug("main(): all_tags → %s", all_tags)
            all_tags.update(body_tags)
            tags = ", ".join(sorted(all_tags))

        word_count = len(body.split())
        logger.debug("main(): word_count → %s", word_count)

        # Dates — normalize to UTC ISO 8601 for consistent temporal queries
        ctime = os.path.getctime(full_path)
        logger.debug("main(): ctime → %s", ctime)
        ctime_iso = datetime.fromtimestamp(ctime, tz=timezone.utc).isoformat()
        logger.debug("main(): ctime_iso → %s", ctime_iso)
        modified = datetime.fromtimestamp(mtime, tz=timezone.utc).isoformat()
        logger.debug("main(): modified → %s", modified)

        raw_created = frontmatter.get("created", frontmatter.get("date", ""))
        logger.debug("main(): raw_created → %s", raw_created)
        created = normalize_date(str(raw_created), fallback=ctime_iso)
        logger.debug("main(): created → %s", created)

        # Truncate long bodies
        if len(body) > 50000:
            body = body[:50000] + "..."
            logger.debug("main(): body → %s", body)

        nid = file_id(full_path, vault_path)
        logger.debug("main(): nid → %s", nid)
        title_to_id[title.lower()] = nid

        emit({
            "upsert": "note",
            "external_id": nid,
            "fields": {
                "title": title,
                "body": body,
                "path": rel_path,
                "tags": tags,
                "created": created,
                "modified": modified,
                "word_count": word_count,
            }
        })
        count += 1

        # Collect wikilinks for second pass
        wikilinks = extract_wikilinks(body)
        logger.debug("main(): wikilinks → %s", wikilinks)
        if wikilinks:
            note_links[nid] = wikilinks

        if mtime > max_mtime:
            max_mtime = mtime

    # Second pass: emit links between notes
    link_count = 0
    logger.debug("main(): link_count → %s", link_count)
    for source_id, targets in note_links.items():
        for target_name in targets:
            target_id = title_to_id.get(target_name.lower())
            logger.debug("main(): target_id → %s", target_id)
            if target_id and target_id != source_id:
                emit({
                    "link": "note",
                    "id": source_id,
                    "to": "note",
                    "to_id": target_id,
                })
                link_count += 1

    # Emit cursor
    if max_mtime > 0:
        emit({"cursor": str(max_mtime)})

    log("info", f"Synced {count} notes, {link_count} links")
    logger.debug("<<< Exiting main()")


if __name__ == "__main__":
    main()
