# Wayfinder operations: this repo's GitHub Issues

The map and its tickets are issues on `factor5/nova-archive`. Use `gh api` (REST) for everything: in cloud sessions GitHub GraphQL is refused, so `gh issue`, `gh pr` and other `gh` porcelain fail. Run the commands inside the clone; `gh api` fills `{owner}/{repo}` from the git remote.

Issue bodies and comments are Markdown in a file: write it to the session's scratchpad and pass it with `-F body=@<file>`, never inline (quotes and backticks break). Write cross-references only with real numbers: a placeholder `#<n>` links to an unrelated issue or pull request (issues and PRs share one number space).

## Ids

An issue has two numbers. The **number** (`#12`) is what people see and what URLs use. The **id** (a long integer, `.id` in the API) is what the sub-issue and blocking calls take. Every create below prints both; keep them.

```sh
gh api repos/{owner}/{repo}/issues/<number> --jq .id
```

## Labels

Created on 2026-12-19; run again only if one is missing (an existing label is left as it is).

```sh
for l in map research prototype grilling task; do gh api repos/{owner}/{repo}/labels -f name="wayfinder:$l" -f color=5319e7 --silent 2>/dev/null || true; done
for s in dune forever-war neuromancer doomsday-book; do gh api repos/{owner}/{repo}/labels -f name="game:$s" -f color=0e8a16 --silent 2>/dev/null || true; done
for a in app engine tests data; do gh api repos/{owner}/{repo}/labels -f name="$a" -f color=1d76db --silent 2>/dev/null || true; done
```

A new game gets its `game:<slug>` label when it is first planned.

## Map

```sh
gh api repos/{owner}/{repo}/issues -f title="<effort name>" -F body=@map.md \
  -f 'labels[]=wayfinder:map' -f 'labels[]=<area label>' --jq '{number, id, html_url}'
```

- **Read the map**: `gh api repos/{owner}/{repo}/issues/<map> --jq '{title, state, body}'`
- **Update the body** (Decisions so far, Not yet specified, Out of scope): read it again right before writing, since other sessions may have changed it, edit the file, then `gh api -X PATCH repos/{owner}/{repo}/issues/<map> -F body=@map.md --silent`.
- **List maps**: `gh api 'repos/{owner}/{repo}/issues?labels=wayfinder:map&state=open' --jq '.[] | "#\(.number) \(.title)"'`

## Ticket

```sh
gh api repos/{owner}/{repo}/issues -f title="<question as a name>" -F body=@ticket.md \
  -f 'labels[]=wayfinder:<type>' -f 'labels[]=<area label>' --jq '{number, id, html_url}'
gh api -X POST repos/{owner}/{repo}/issues/<map>/sub_issues -F sub_issue_id=<ticket id> --silent
```

- **Read a ticket**: `gh api repos/{owner}/{repo}/issues/<n> --jq '{title, state, body, labels: [.labels[].name], assignees: [.assignees[].login]}'` and its comments (the answer lives there): `gh api repos/{owner}/{repo}/issues/<n>/comments --jq '.[].body'`.
- **All tickets of a map**: `gh api --paginate repos/{owner}/{repo}/issues/<map>/sub_issues --jq '.[] | "#\(.number) \(.state) \(.title)"'`

## Blocking

GitHub's native issue dependencies, so the issue page shows what blocks what. Wire them in a second pass, once every ticket has its id:

```sh
gh api -X POST repos/{owner}/{repo}/issues/<blocked number>/dependencies/blocked_by -F issue_id=<blocker id> --silent
```

- **Open blockers of a ticket** (0 means startable): `gh api repos/{owner}/{repo}/issues/<n> --jq '.issue_dependencies_summary.blocked_by // 0'`
- **Remove an edge**: `gh api -X DELETE repos/{owner}/{repo}/issues/<blocked number>/dependencies/blocked_by/<blocker id>`

## Frontier

The map's open sub-issues with no assignee and no open blocker, in map order; the first wins.

```sh
gh api --paginate repos/{owner}/{repo}/issues/<map>/sub_issues \
  --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and ((.issue_dependencies_summary.blocked_by // 0) == 0)) | "#\(.number) \(.title) [\([.labels[].name] | join(","))]"'
```

## Claim

The session's first write on a ticket:

```sh
gh api -X POST repos/{owner}/{repo}/issues/<n>/assignees -f "assignees[]=$(gh api user --jq .login)" --silent
```

## Resolve

```sh
gh api repos/{owner}/{repo}/issues/<n>/comments -F body=@answer.md --silent
gh api -X PATCH repos/{owner}/{repo}/issues/<n> -f state=closed -f state_reason=completed --silent
```

Then add the pointer (`- [<ticket title>](<html_url>): <one-line gist>`) under the map's `## Decisions so far`.

**Out of scope**: comment why, then close with `-f state_reason=not_planned`, and add the line under the map's `## Out of scope` instead.
