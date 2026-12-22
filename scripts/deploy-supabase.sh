#!/usr/bin/env bash
# One-shot setup of the Supabase backend for an existing Supabase project.
#   scripts/deploy-supabase.sh <project-ref> <export-dir> [--import]
# Needs: `npx supabase login` done, SUPABASE_DB_PASSWORD, and the Convex secrets
# (GEMINI_API_KEY, GEMINI_MODEL, PASSWORD_VAULT_KEY, PDP_TOKEN) in the environment.
set -euo pipefail
REF=$1
EXPORT_DIR=$2
DO_IMPORT=${3:-}
cd "$(dirname "$0")/.."
: "${SUPABASE_DB_PASSWORD:?}"

SUPABASE_URL="https://$REF.supabase.co"
CRON_SECRET=${CRON_SECRET:-$(openssl rand -hex 32)}

echo "== link + schema"
npx supabase link --project-ref "$REF" --yes
node scripts/gen-schema-sql.mjs
npx supabase db push --remote --password "$SUPABASE_DB_PASSWORD" --yes

echo "== secrets + function"
npx supabase secrets set --project-ref "$REF" --yes \
  CRON_SECRET="$CRON_SECRET" GEMINI_API_KEY="${GEMINI_API_KEY:-}" GEMINI_MODEL="${GEMINI_MODEL:-}" \
  PASSWORD_VAULT_KEY="$PASSWORD_VAULT_KEY" PDP_TOKEN="${PDP_TOKEN:-}" \
  TELEGRAM_BOT_TOKEN="${TELEGRAM_BOT_TOKEN:-}" TELEGRAM_CHAT_ID="${TELEGRAM_CHAT_ID:-}" \
  HOMEWORK_BOT_TOKEN="${HOMEWORK_BOT_TOKEN:-}" HOMEWORK_CHAT_ID="${HOMEWORK_CHAT_ID:-}" \
  HOMEWORK_OWNER_ID="${HOMEWORK_OWNER_ID:-}" HOMEWORK_WEBHOOK_SECRET="${HOMEWORK_WEBHOOK_SECRET:-}"
node scripts/build-functions.mjs
npx supabase functions deploy api --project-ref "$REF" --no-verify-jwt --use-api --yes

SERVICE_KEY=$(npx supabase projects api-keys --project-ref "$REF" -o json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const k=JSON.parse(s);console.log((k.find(x=>x.name==="service_role")||{}).api_key)})')
ANON_KEY=$(npx supabase projects api-keys --project-ref "$REF" -o json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const k=JSON.parse(s);console.log((k.find(x=>x.name==="anon")||{}).api_key)})')

# Session-mode pooler (IPv4). Newer projects live on aws-1, older on aws-0.
DB_URL=""
for host in aws-1-eu-central-1 aws-0-eu-central-1; do
  url="postgresql://postgres.$REF:$SUPABASE_DB_PASSWORD@$host.pooler.supabase.com:5432/postgres"
  if node -e "import('postgres').then(async({default:p})=>{const s=p(process.argv[1],{connect_timeout:8});await s\`select 1\`;await s.end()}).catch(()=>process.exit(1))" "$url"; then DB_URL=$url; break; fi
done
[ -n "$DB_URL" ] || { echo "could not reach the database pooler"; exit 1; }

echo "== cron (pg_cron + pg_net)"
FN_URL="$SUPABASE_URL/functions/v1/api/cron"
node - "$DB_URL" "$FN_URL" "$CRON_SECRET" <<'EOF'
const [db, fnUrl, secret] = process.argv.slice(2)
const { default: postgres } = await import('postgres')
const sql = postgres(db, { prepare: false })
await sql`create extension if not exists pg_cron`
await sql`create extension if not exists pg_net`
const call = (body) => `select net.http_post(url := '${fnUrl}', headers := '{"Content-Type":"application/json","x-cron-secret":"${secret}"}'::jsonb, body := '${JSON.stringify(body)}'::jsonb, timeout_milliseconds := 150000)`
const jobs = [
  ['run-due-jobs', '* * * * *', call({})],
  // Same times as convex/crons.js (UTC).
  ['close-monthly-coin-goal', '5 19 * * *', call({ fn: 'monthlyGoal:closeMonth', args: {} })],
  ['recompute-student-stats', '30 19 * * *', call({ fn: 'studentStats:recomputeAll', args: {} })],
]
for (const [name, schedule, cmd] of jobs) await sql`select cron.schedule(${name}, ${schedule}, ${cmd})`
console.log('cron jobs:', (await sql`select jobname, schedule from cron.job`).map((j) => `${j.jobname} ${j.schedule}`).join(', '))
await sql.end()
EOF

if [ "$DO_IMPORT" = "--import" ]; then
  echo "== data"
  DB_URL="$DB_URL" SUPABASE_URL="$SUPABASE_URL" SERVICE_KEY="$SERVICE_KEY" node scripts/import-convex-export.mjs "$EXPORT_DIR" --wipe
fi

cat > .env.production.local <<EOF
VITE_SUPABASE_URL=$SUPABASE_URL
VITE_SUPABASE_ANON_KEY=$ANON_KEY
EOF
echo "== done. Vercel env: VITE_SUPABASE_URL=$SUPABASE_URL VITE_SUPABASE_ANON_KEY=<anon key> (also in .env.production.local)"
