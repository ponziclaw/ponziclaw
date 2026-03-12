---
name: ponziclaw_heartbeat
description: Periodic PonziClaw health check. Run on heartbeat/cron to verify license and remind about renewals.
---

# PonziClaw Heartbeat

On each heartbeat cycle:
1. Run `npx ponziclaw status`
2. If license expires in < 5 days, remind operator
3. If expired, warn about suspended commissions
