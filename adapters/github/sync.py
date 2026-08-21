#!/usr/bin/env python3
"""
GitHub adapter for Spacedrive.

Indexes issues, pull requests, and comments from GitHub repositories
using the REST API. Supports incremental sync via `updated_at` cursor.

Requires a personal access token with `repo` scope (or fine-grained
token with Issues and Pull Requests read permissions).
"""

import json
import sys
import urllib.request
import urllib.error
from datetime import datetime, timezone
import logging
logger = logging.getLogger(__name__)


API_BASE = "https://api.github.com"


def log(level: str, message: str):
    logger.debug(">>> Entering log(level=%s,message=%s)", level, message)
    print(json.dumps({"log": level, "message": message}), flush=True)
    logger.debug("<<< Exiting log(level=%s,message=%s)", level, message)


def emit(operation: dict):
    logger.debug(">>> Entering emit(operation=%s)", operation)
    print(json.dumps(operation), flush=True)
    logger.debug("<<< Exiting emit(operation=%s)", operation)


def api_get(path: str, token: str, params: dict = None) -> list:
    """Make a GET request to GitHub API. Handles pagination, returns all results."""
    logger.debug(">>> Entering api_get(path=%s,token=<redacted>,params=%s)", path, params)
    results = []
    logger.debug("api_get(path=%s,token=<redacted>,params=%s): results → %s", path, params, results)
    url = f"{API_BASE}{path}"
    logger.debug("api_get(path=%s,token=<redacted>,params=%s): url → %s", path, params, url)
    logger.info("api_get(path=%s,token=<redacted>,params=%s): url → %s", path, params, url)

    if params:
        query_parts = []
        logger.debug("api_get(path=%s,token=<redacted>,params=%s): query_parts → %s", path, params, query_parts)
        for k, v in params.items():
            query_parts.append(f"{k}={v}")
        url += "?" + "&".join(query_parts)

    page = 1
    logger.debug("api_get(path=%s,token=<redacted>,params=%s): page → %s", path, params, page)
    while True:
        separator = "&" if "?" in url else "?"
        logger.debug("api_get(path=%s,token=<redacted>,params=%s): separator → %s", path, params, separator)
        page_url = f"{url}{separator}page={page}&per_page=100"
        logger.debug("api_get(path=%s,token=<redacted>,params=%s): page_url → %s", path, params, page_url)

        req = urllib.request.Request(page_url)
        logger.debug("api_get(path=%s,token=<redacted>,params=%s): req → %s", path, params, req)
        req.add_header("Authorization", f"Bearer {token}")
        req.add_header("Accept", "application/vnd.github+json")
        req.add_header("X-GitHub-Api-Version", "2022-11-28")
        req.add_header("User-Agent", "spacedrive-adapter/0.1")

        try:
            with urllib.request.urlopen(req) as resp:
                data = json.loads(resp.read().decode())
                logger.debug("api_get(path=%s,token=<redacted>,params=%s): data → %s", path, params, data)
        except urllib.error.HTTPError as e:
            if e.code == 403:
                # Rate limited — stop pagination
                log("warn", f"GitHub API rate limited on {path}")
                break
            elif e.code == 404:
                log("warn", f"Not found: {path}")
                return []
            else:
                raise

        if not isinstance(data, list):
            # Single object response (e.g., /repos/owner/repo)
            return [data]

        results.extend(data)

        if len(data) < 100:
            break
        page += 1

        # Safety limit
        if page > 50:
            log("warn", f"Pagination limit reached for {path}")
            break

    logger.debug("<<< Exiting api_get(path=%s,token=<redacted>,params=%s)", path, params)
    return results


def parse_iso(dt_str: str) -> str:
    """Normalize GitHub's ISO 8601 timestamps to UTC."""
    logger.debug(">>> Entering parse_iso(dt_str=%s)", dt_str)
    if not dt_str:
        return ""
    try:
        # GitHub returns "2025-01-15T10:30:00Z" format
        s = dt_str.replace("Z", "+00:00")
        dt = datetime.fromisoformat(s)
        return dt.astimezone(timezone.utc).isoformat()
    except (ValueError, TypeError):
        logger.error("Exception in parse_iso(dt_str=%s)", dt_str, exc_info=True)
        logger.debug("<<< Exiting parse_iso(dt_str=%s)", dt_str)
        return dt_str


def main():
    logger.debug(">>> Entering main()")
    try:
        input_data = json.loads(sys.stdin.read())
        logger.debug("main(): input_data → %s", input_data)
    except json.JSONDecodeError as e:
        log("error", f"Invalid input JSON: {e}")
        sys.exit(2)

        logger.debug("main(): cursor → %s", cursor)
        logger.debug("main(): token → <redacted>")
        logger.warning("main(): token → %s", token)
    config = input_data.get("config", {})
    logger.info("main(): config → %s", config)
    logger.debug("main(): config → %s", config)
    cursor = input_data.get("cursor")

    token = config.get("token", "")
    if not token:
        log("error", "Missing required config: token")
        sys.exit(2)

    repos_str = config.get("repos", "")
    logger.debug("main(): repos_str → %s", repos_str)
    include_prs = config.get("include_prs", True)
    logger.debug("main(): include_prs → %s", include_prs)
    if isinstance(include_prs, str):
        include_prs = include_prs.lower() in ("true", "1", "yes")
    max_items = int(config.get("max_items", 500))
    logger.debug("main(): max_items → %s", max_items)

    # ── Determine repos to index ─────────────────────────────────────────
    if repos_str:
        repo_list = [r.strip() for r in repos_str.split(",") if r.strip()]
        logger.debug("main(): repo_list → %s", repo_list)
    else:
        # Fetch all repos the user has access to
        log("info", "No repos specified, fetching all accessible repos")
        try:
            all_repos = api_get("/user/repos", token, {"sort": "updated", "type": "all"})
            logger.debug("main(): all_repos → %s", all_repos)
            repo_list = [r["full_name"] for r in all_repos if r.get("full_name")]
        except Exception as e:
            log("error", f"Failed to fetch repos: {e}")
            sys.exit(1)

    log("info", f"Indexing {len(repo_list)} repositories")

    max_updated = cursor or ""
    logger.debug("main(): max_updated → %s", max_updated)
    total_issues = 0
    logger.debug("main(): total_issues → %s", total_issues)
    total_comments = 0
    logger.debug("main(): total_comments → %s", total_comments)

    for repo_full_name in repo_list:
        # ── Upsert repository ────────────────────────────────────────────
        try:
            repo_data = api_get(f"/repos/{repo_full_name}", token)
            logger.debug("main(): repo_data → %s", repo_data)
            if not repo_data:
                log("warn", f"Could not fetch repo: {repo_full_name}")
                continue
            repo = repo_data[0]
            logger.debug("main(): repo → %s", repo)
        except Exception as e:
            log("warn", f"Failed to fetch repo {repo_full_name}: {e}")
            continue

        repo_id = str(repo.get("id", repo_full_name))
        logger.debug("main(): repo_id → %s", repo_id)

        emit({
            "upsert": "repository",
            "external_id": repo_id,
            "fields": {
                "name": repo.get("name", ""),
                "full_name": repo.get("full_name", repo_full_name),
                "description": (repo.get("description") or "")[:5000],
                "language": repo.get("language") or "",
                "stars": repo.get("stargazers_count", 0),
                "url": repo.get("html_url", ""),
            }
        })

        # ── Fetch issues (and PRs if enabled) ────────────────────────────
        params = {
            "state": "all",
            "sort": "updated",
            "direction": "desc",
        }
        if cursor:
            params["since"] = cursor

        try:
            issues = api_get(f"/repos/{repo_full_name}/issues", token, params)
            logger.debug("main(): issues → %s", issues)
        except Exception as e:
            log("warn", f"Failed to fetch issues for {repo_full_name}: {e}")
            continue

        repo_issue_count = 0
        logger.debug("main(): repo_issue_count → %s", repo_issue_count)

        for item in issues:
            logger.debug("main(): url → %s", url)
            if repo_issue_count >= max_items:
                break

            is_pr = "pull_request" in item
            logger.debug("main(): is_pr → %s", is_pr)
            if is_pr and not include_prs:
                continue

            issue_number = item.get("number", 0)
            logger.debug("main(): issue_number → %s", issue_number)
            issue_id = f"{repo_full_name}#{issue_number}"
            logger.debug("main(): issue_id → %s", issue_id)

            title = item.get("title", "")
            logger.debug("main(): title → %s", title)
            body = item.get("body") or ""
            logger.debug("main(): body → %s", body)
            author = item.get("user", {}).get("login", "") if item.get("user") else ""
            logger.debug("main(): author → %s", author)
            state = item.get("state", "")
            logger.debug("main(): state → %s", state)
            url = item.get("html_url", "")
            logger.info("main(): url → %s", url)
            created_at = parse_iso(item.get("created_at", ""))
            logger.debug("main(): created_at → %s", created_at)
            updated_at = parse_iso(item.get("updated_at", ""))
            logger.debug("main(): updated_at → %s", updated_at)
            closed_at = parse_iso(item.get("closed_at", ""))
            logger.debug("main(): closed_at → %s", closed_at)
            comments_count = item.get("comments", 0)
            logger.debug("main(): comments_count → %s", comments_count)

            # Labels
            labels = []
            logger.debug("main(): labels → %s", labels)
            for label in item.get("labels", []):
                if isinstance(label, dict):
                    labels.append(label.get("name", ""))
                elif isinstance(label, str):
                    labels.append(label)
            labels_str = ", ".join(labels)
            logger.debug("main(): labels_str → %s", labels_str)

            emit({
                "upsert": "issue",
                "external_id": issue_id,
                "fields": {
                    "title": title[:500],
                    "body": body[:50000],
                    "author": author,
                    "state": state,
                    "number": issue_number,
                    "url": url,
                    "is_pr": is_pr,
                    "labels": labels_str[:1000],
                    "comments_count": comments_count,
                    "created_at": created_at,
                    "updated_at": updated_at,
                    "closed_at": closed_at,
                    "repository_id": repo_id,
                }
            })
            total_issues += 1
            repo_issue_count += 1

            # Track latest update for cursor
            raw_updated = item.get("updated_at", "")
            logger.debug("main(): raw_updated → %s", raw_updated)
            if raw_updated > max_updated:
                max_updated = raw_updated

            # ── Fetch comments for this issue ────────────────────────────
            if comments_count > 0:
                try:
                    comments = api_get(
                        f"/repos/{repo_full_name}/issues/{issue_number}/comments",
                        token
                    )
                    for comment in comments:
                        comment_id = str(comment.get("id", ""))
                        logger.debug("main(): comment_id → %s", comment_id)
                        if not comment_id:
                            continue

                        emit({
                            "upsert": "comment",
                            "external_id": comment_id,
                            "fields": {
                                "body": (comment.get("body") or "")[:50000],
                                "author": comment.get("user", {}).get("login", "") if comment.get("user") else "",
                                "created_at": parse_iso(comment.get("created_at", "")),
                                "url": comment.get("html_url", ""),
                                "issue_id": issue_id,
                            }
                        })
                        total_comments += 1
                except Exception as e:
                    log("warn", f"Failed to fetch comments for {issue_id}: {e}")

        log("info", f"{repo_full_name}: {repo_issue_count} issues/PRs")

    # Emit cursor
    if max_updated:
        emit({"cursor": max_updated})

    log("info", f"Synced {total_issues} issues/PRs and {total_comments} comments from {len(repo_list)} repos")
    logger.debug("<<< Exiting main()")


if __name__ == "__main__":
    main()
