#!/usr/bin/env bash
# Wipe the application data through the public API, then seed fresh employees
# and policies linked by the integer employee id.
#
# Usage:
#   ./seed.sh                     # local API, asks before wiping
#   FORCE=1 ./seed.sh             # no prompt
#   API_BASE=https://host/api FORCE=1 ./seed.sh
#   EMPLOYEE_COUNT=150 FORCE=1 ./seed.sh
#
# Only the HTTP API is used, so this works against local or remote deployments.
set -euo pipefail

API_BASE="${API_BASE:-http://127.0.0.1:3100/api}"
FORCE="${FORCE:-0}"
EMPLOYEE_COUNT="${EMPLOYEE_COUNT:-100}"
POLICIES_MIN="${POLICIES_MIN:-2}"
POLICIES_MAX="${POLICIES_MAX:-4}"

command -v curl >/dev/null || { echo "curl is required" >&2; exit 1; }
command -v jq >/dev/null || { echo "jq is required" >&2; exit 1; }

if [ "$EMPLOYEE_COUNT" -lt 100 ]; then
  echo "EMPLOYEE_COUNT must be at least 100 (got $EMPLOYEE_COUNT)" >&2
  exit 1
fi
if [ "$POLICIES_MIN" -lt 2 ] || [ "$POLICIES_MAX" -lt "$POLICIES_MIN" ]; then
  echo "POLICIES_MIN must be >= 2 and POLICIES_MAX >= POLICIES_MIN" >&2
  exit 1
fi

api() {
  local method="$1" path="$2" body="${3:-}"
  if [ -n "$body" ]; then
    curl -fsS -X "$method" -H "Content-Type: application/json" \
      --data "$body" "$API_BASE$path"
  else
    curl -fsS -X "$method" "$API_BASE$path"
  fi
}

if [ "$FORCE" != "1" ]; then
  read -r -p "This deletes ALL employees and policies at $API_BASE. Continue? [y/N] " answer
  case "$answer" in
    y|Y|yes|YES) ;;
    *) echo "Aborted."; exit 0 ;;
  esac
fi

echo "Wiping existing policies..."
while IFS= read -r record_id; do
  [ -n "$record_id" ] || continue
  api DELETE "/policies/$record_id" >/dev/null || true
done < <(api GET "/policies" | jq -r '.[].id.key.String // empty')

echo "Wiping existing employees (their policies cascade)..."
while IFS= read -r record_id; do
  [ -n "$record_id" ] || continue
  api DELETE "/employees/$record_id" >/dev/null || true
done < <(api GET "/employees" | jq -r '.[].id.key.String // empty')

first_names=(
  Maya Liam Sofia Noah Priya Ethan Amara Lucas Ava Omar
  Isabella Mateo Zoe Arjun Chloe Daniel Nina Rafael Leila Jonas
)
last_names=(
  Chen Okafor Ramirez Williams Nair Brooks Diallo Meyer Patel
  Rossi Kim Nakamura Silva Novak Haddad Laurent Costa Anders Moreau
)
roles=(
  "Engineering Manager" "Software Engineer" "Product Designer" "DevOps Engineer"
  "Data Scientist" "QA Engineer" "HR Manager" "Product Manager" "Data Engineer"
  "Security Engineer"
)
plans=("Basic" "Standard" "Premium" "Gold" "Platinum")
statuses=("Active" "Pending" "Expired")

first_count=${#first_names[@]}
last_count=${#last_names[@]}
role_count=${#roles[@]}
plans_count=${#plans[@]}
statuses_count=${#statuses[@]}

echo "Creating $EMPLOYEE_COUNT employees, each with $POLICIES_MIN-$POLICIES_MAX policies..."
policy_index=0
for ((i = 1; i <= EMPLOYEE_COUNT; i++)); do
  first_name="${first_names[$(((i - 1) % first_count))]}"
  last_name="${last_names[$(((i - 1) * 7 % last_count))]}"
  role="${roles[$(((i - 1) % role_count))]}"
  email="${first_name,,}.${last_name,,}${i}@example.com"

  created=$(api POST "/employees" "$(jq -nc \
    --arg first "$first_name" --arg last "$last_name" \
    --arg email "$email" --arg role "$role" \
    '{name:{first_name:$first,last_name:$last},email:$email,role:$role}')")

  employee_id=$(jq -r '.employee_id // empty' <<< "$created")
  if [ -z "$employee_id" ]; then
    echo "Server did not return an integer employee_id; is the new backend deployed?" >&2
    exit 1
  fi

  policy_count=$((POLICIES_MIN + RANDOM % (POLICIES_MAX - POLICIES_MIN + 1)))
  for ((n = 0; n < policy_count; n++)); do
    plan="${plans[$((policy_index % plans_count))]}"
    status="${statuses[$((policy_index % statuses_count))]}"
    year=$((2024 + RANDOM % 3))
    month=$(printf "%02d" $((RANDOM % 12 + 1)))
    day=$(printf "%02d" $((RANDOM % 27 + 1)))
    policy_index=$((policy_index + 1))

    api POST "/policies" "$(jq -nc \
      --arg first "$first_name" --arg last "$last_name" \
      --argjson employee_id "$employee_id" \
      --arg plan "$plan" --arg status "$status" \
      --arg date "$year-$month-$day" \
      '{employee_id:$employee_id,name:{first_name:$first,last_name:$last},plan:$plan,status:$status,effective_date:$date}')" >/dev/null
  done

  if ((i % 10 == 0)); then
    echo "  created $i/$EMPLOYEE_COUNT employees..."
  fi
done

echo "Done. Seeded $EMPLOYEE_COUNT employees and $policy_index policies."
