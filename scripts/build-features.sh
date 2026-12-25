#!/usr/bin/env bash
# Builds the open features in docs/ROADMAP.md, one after another. Each feature gets a fresh
# `claude -p` session, which is the same as /clear, and ends as one local commit. The script
# stops when nothing is left or at the first feature that fails. It never pushes or deploys.
#
#   scripts/build-features.sh [-n COUNT] [--resume] [--dry-run]
#
#   -n COUNT    build at most COUNT features
#   --resume    start with uncommitted work in the tree, left by a [~] feature
#   --dry-run   print the next feature and its prompt, then exit
#
# Unlike autopilot.sh, it needs nothing from .claude/. The two share a lock, so only one runs.
# Logs: ~/.cache/buzzr-autopilot/build-<UTC timestamp>/

set -euo pipefail

SESSION_TIMEOUT=3h
MAX_FEATURES=1000
RESUME=0
DRY_RUN=0

while (($#)); do
  case $1 in
    -n)
      MAX_FEATURES=${2:-}
      [[ $MAX_FEATURES =~ ^[1-9][0-9]*$ ]] || { echo "-n needs a positive number" >&2; exit 2; }
      shift
      ;;
    --resume) RESUME=1 ;;
    --dry-run) DRY_RUN=1 ;;
    -h | --help) sed -n '2,/^$/p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done

SELF=$(realpath -- "${BASH_SOURCE[0]}")
cd "$(dirname -- "$SELF")/.."

# Files a session must not change, checked after each one.
PROTECTED=(docs/SPEC.md scripts/autopilot.sh scripts/build-features.sh)

# Deny rules hold in every permission mode. Kim's RTK hook rewrites commands to `rtk <command>`,
# so each one is denied in that form too.
DENY=(AskUserQuestion 'Bash(rtk proxy:*)')
for c in 'git push' 'git reset' 'git clean' 'git checkout' 'git restore' 'git rebase' 'git stash' \
  gh ssh scp docker sudo; do
  DENY+=("Bash($c:*)" "Bash(rtk $c:*)")
done

say() { printf '%s %s\n' "$(date +%T)" "$*"; }
die() {
  say "STOP: $*"
  notify-send -a 'Buzzr build' 'Stopped' "$*" 2>/dev/null || true
  exit 1
}

mark_of() { sed -nE "s/^- \[(.)\] $1 .*/\1/p" docs/ROADMAP.md | head -1; }
title_of() { sed -nE "s/^- \[.\] $1 (.*)/\1/p" docs/ROADMAP.md | head -1; }
dirty() { [[ -n $(git status --porcelain) ]]; }

# The [~] feature if there is one, else the first [ ] feature whose dependencies are all [x].
next_feature() {
  awk '
    /^- \[.\] [FB][0-9]+[a-z]? / { id = $0; sub(/^- \[.\] /, "", id); sub(/ .*/, "", id)
      mark[id] = substr($0, 4, 1); order[++n] = id; next }
    /^## / { id = "" }
    id != "" && /^ +- Depends:/ { deps[id] = $0 }
    END {
      for (i = 1; i <= n; i++) if (mark[order[i]] == "~") { print order[i]; exit }
      for (i = 1; i <= n; i++) {
        if (mark[order[i]] != " ") continue
        rest = deps[order[i]]; ok = 1
        while (match(rest, /[FB][0-9]+[a-z]?/)) {
          if (mark[substr(rest, RSTART, RLENGTH)] != "x") ok = 0
          rest = substr(rest, RSTART + RLENGTH)
        }
        if (ok) { print order[i]; exit }
      }
    }' docs/ROADMAP.md
}

prompt_for() {
  cat <<EOF
Build $1 ($2) from docs/ROADMAP.md. Build only this feature, commit it, then stop.

You are running unattended, started by scripts/build-features.sh. Nobody can answer questions. Where you would ask Kim, take the simplest choice that meets the spec and record it in docs/DECISIONS.md.

1. Read first: the $1 entry with its milestone's intro and rules in docs/ROADMAP.md, the newest three entries in docs/PROGRESS.md, the DECISIONS.md rows and the "Proposed spec changes" text about this feature, the parts of docs/SPEC.md it touches, and design.md if anything visible changes. The docs are long, so grep for the part you need.
2. Run git status. Uncommitted work is an earlier unattended attempt at $1: keep what is sound, fix the rest and carry on. Never discard it.
3. Change the entry's marker in docs/ROADMAP.md to [~], then build it. Write tests for every "Done when" bullet. Do not weaken or skip existing tests. Ideas outside the feature go under Backlog.
4. If anything visible changed, playtest it in a real browser at the sizes the entry names. /usr/bin/chromium is installed and can be driven headless; keep scripts and screenshots in .playtest/$1/, which git ignores. Look at the screenshots and fix what is wrong. Stop the servers you started.
5. A check only Kim can do (a real phone, reviewing Taglish) does not block the feature. Write its exact steps under "Kim checks" in the PROGRESS entry.
6. Run format:check, lint, typecheck, test and build. All must pass. Then review your own diff against each "Done when" bullet and fix what you find.
7. Add a docs/PROGRESS.md entry at the top, using the template there, and any docs/DECISIONS.md rows. Mark $1 [x] in docs/ROADMAP.md and collapse its entry to that one line, like the finished ones.
8. Make one commit on the current branch with the code and the docs, titled "feat: $1 $2" ("fix:" for a bug). Leave the working tree clean.

If the same problem survives three real attempts, mark the entry [!] with a "Blocked:" line that says why, leave the work uncommitted, and stop.

Never push, deploy, or edit ${PROTECTED[*]}. Do not touch files outside this repository.
EOF
}

# One line per tool call, plus the closing message. The full stream is in the .jsonl log.
SHOW='fromjson? |
  if .type == "assistant" and (.parent_tool_use_id // "") == "" then
    .message.content[]? | select(.type == "tool_use")
    | "  · \(.name) " + ((.input.description // .input.file_path // .input.command // .input.skill // "")
      | tostring | gsub("[\r\n\t]+"; " ") | .[0:120])
  elif .type == "result" then "\n\(.result // .subtype // "")\n"
  else empty end'

# run_session LOG PROMPT: one fresh session. Returns its exit code. The push URL and the gh
# token are dead inside it, in case a push gets past the deny rules. No MCP servers: an
# unattended session has no business in Kim's mail or calendar.
run_session() {
  local rc=0
  GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=remote.origin.pushurl GIT_CONFIG_VALUE_0=sessions-never-push \
    GH_TOKEN=sessions-never-use-gh \
    timeout --foreground --kill-after=60 "$SESSION_TIMEOUT" \
    claude -p "$2" --output-format stream-json --verbose --permission-mode auto \
    --strict-mcp-config --disallowedTools "${DENY[@]}" \
    </dev/null 2>"$1.err" 9>&- | tee "$1.jsonl" | jq -Rr --unbuffered "$SHOW" || rc=${PIPESTATUS[0]}
  return "$rc"
}

# The epoch a usage limit resets, if the session was cut off by one. Otherwise nothing.
limit_reset() {
  jq -Rrn '[inputs | fromjson? | select(.type == "rate_limit_event") | .rate_limit_info] | last
    | select(.status == "rejected") | .resetsAt // empty | floor' "$1.jsonl"
}

# ---------------------------------------------------------------------------------------------

if ((DRY_RUN)); then
  id=$(next_feature)
  [[ -n $id ]] || { say "Nothing to build."; exit 0; }
  dirty && say "The tree has uncommitted changes; a real run needs them committed first."
  say "Next: $id $(title_of "$id")"
  echo
  prompt_for "$id" "$(title_of "$id")"
  exit 0
fi

# Keep the machine awake for the whole run.
if [[ -z ${BUILD_INHIBITED:-} ]] && systemd-inhibit --what=idle:sleep --why=probe true 2>/dev/null; then
  export BUILD_INHIBITED=1
  args=(-n "$MAX_FEATURES")
  ((RESUME)) && args+=(--resume)
  exec systemd-inhibit --what=idle:sleep --who=buzzr-build --why='Building Buzzr features' "$SELF" "${args[@]}"
fi

CACHE=${XDG_CACHE_HOME:-$HOME/.cache}/buzzr-autopilot
RUN=$CACHE/build-$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$RUN"
exec 9>"$CACHE/lock"
flock -n 9 || die "another autopilot run is going"
trap 'say "Interrupted. Uncommitted work is still in the tree; --resume carries on."; exit 130' INT TERM

if dirty && ! ((RESUME)); then
  die "the tree has uncommitted changes. Commit them first, or use --resume if they belong to a [~] feature"
fi

say "Logs: $RUN"
built=0
session=0
while ((built < MAX_FEATURES)); do
  id=$(next_feature)
  [[ -n $id ]] || break
  # Half-built work belongs to a [~] feature; starting a new one on top would mix the two.
  if dirty && [[ $(mark_of "$id") != '~' ]]; then
    die "uncommitted changes, but no feature is marked [~]; commit or stash them"
  fi
  title=$(title_of "$id")
  head=$(git rev-parse HEAD)
  session=$((session + 1))
  log=$RUN/$session-$id
  say "━━ $id $title"

  rc=0
  run_session "$log" "$(prompt_for "$id" "$title")" || rc=$?

  git diff --quiet "$head" -- "${PROTECTED[@]}" || die "$id changed a protected file (${PROTECTED[*]}); look before you go on"
  [[ $(mark_of "$id") != '!' ]] || die "$id is blocked; see its entry in docs/ROADMAP.md"

  if [[ $(mark_of "$id") != x || $(git rev-parse HEAD) == "$head" ]]; then
    reset=$(limit_reset "$log")
    now=$(date +%s)
    if [[ -n $reset ]] && ((reset > now)); then
      say "Usage limit. Waiting until $(date -d "@$reset" '+%a %H:%M'), then resuming $id."
      # A session cut off before it set its marker would look like stray changes.
      sed -i -E "s/^- \[ \] $id /- [~] $id /" docs/ROADMAP.md
      sleep $((reset - now + 120))
      continue
    fi
    die "$id did not finish (exit $rc). See $log.jsonl and $log.err"
  fi
  dirty && die "$id is committed but left uncommitted changes behind"

  say "Checking $id"
  for step in format:check lint typecheck test build; do
    npm run "$step" >>"$log.checks" 2>&1 || die "$id is committed but 'npm run $step' fails. See $log.checks"
  done
  built=$((built + 1))
  say "✔ $id: $(git log -1 --format='%h %s')"
  notify-send -a 'Buzzr build' "$id done" "$title" 2>/dev/null || true
done

left=$(grep -cE '^- \[[ ~!]\] [FB][0-9]' docs/ROADMAP.md || true)
say "Finished: $built built, $left left on the roadmap. Nothing was pushed."
