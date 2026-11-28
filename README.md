# hearthledger-household-budget

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/farisrzqs/hearthledger-household-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/farisrzqs/hearthledger-household-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Hearthledger is a household budget site that runs entirely in the browser from its own files — no account, no network, no build step. A household tracks income and spending, sets a budget per category with progress bars and over-budget warnings, follows savings goals with a monthly amount needed to reach them, keeps recurring bills in one place with overdue reminders, and reads plain-language reports including a monthly cashflow chart with running balance. Light and dark mode follow the device or a manual toggle. Everything is stored on the device (localStorage), and the site ships with a realistic sample household — the Prasetyo family in Indonesia, six months of rupiah figures (kontrakan, token listrik, SPP, cicilan motor, arisan) — so every page opens full of real figures.

Pages: Dashboard (this month at a glance, bill reminders, spending vs last month), Transactions (add, edit, delete, search, filter), Budgets (per-category limits), Goals (savings targets), Bills (recurring bills, mark paid), Reports (spending by category, income vs spending, monthly cashflow), Settings (currency, appearance, household members, categories, data reset and export/import).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in (writes `out/` with the site, screenshots and `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
