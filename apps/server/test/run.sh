#!/usr/bin/env bash
# Runs the integration tests. Uses $DATABASE_URL if set; otherwise starts a throwaway
# PostgreSQL cluster in a temp directory and removes it afterwards.
set -euo pipefail
cd "$(dirname "$0")/.."
export JWT_SECRET="${JWT_SECRET:-test-secret-test-secret-test-secret-0123}"
export LOGIN_RATE_LIMIT=1000 PAIR_RATE_LIMIT=1000 VAULT_RATE_LIMIT=1000
unset ANTHROPIC_API_KEY

if [ -z "${DATABASE_URL:-}" ]; then
  PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
  if [ -z "$PGBIN" ] || [ ! -x "$PGBIN/initdb" ]; then echo "No DATABASE_URL and no PostgreSQL binaries found" >&2; exit 1; fi
  TMP="$(mktemp -d "${TMPDIR:-/tmp}/sajag-pg.XXXXXX")"
  PORT="${PGPORT_TEST:-5433}"
  cleanup() { "$PGBIN/pg_ctl" -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$TMP"; }
  trap cleanup EXIT
  if [ "$(id -u)" = "0" ]; then
    # initdb refuses to run as root; run the cluster as the postgres/nobody user.
    RUNAS="$(id -u postgres >/dev/null 2>&1 && echo postgres || echo nobody)"
    chown -R "$RUNAS" "$TMP"
    PG() { su -s /bin/sh "$RUNAS" -c "$*"; }
  else
    PG() { sh -c "$*"; }
  fi
  PG "'$PGBIN/initdb' -D '$TMP/data' -U sajag --auth=trust >/dev/null"
  PG "'$PGBIN/pg_ctl' -D '$TMP/data' -o \"-p $PORT -k '$TMP' -c listen_addresses=''\" -l '$TMP/log' -w start >/dev/null"
  PG "'$PGBIN/createdb' -h '$TMP' -p $PORT -U sajag sajag_test"
  export DATABASE_URL="postgres://sajag@/sajag_test?host=$TMP&port=$PORT"
fi

node --import tsx --test --test-concurrency=1 test/*.test.ts
