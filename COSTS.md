# What Chalkline costs, and how to keep it at $0

Chalkline itself is free. The services around it — GitHub, Cloudflare,
your domain registrar — each have a free tier and a metered tier. This
page lists everything in the normal Chalkline workflow that *can* cost
money, what the free allowance is, and how to stay inside it.

Prices and allowances below were checked in December 2026. They change;
the linked pages are the authority.

## The short version

| Thing | Free allowance | Can it bill you? |
| --- | --- | --- |
| GitHub repo, web editor, branches, pull requests, releases | Unlimited, public or private | No |
| Build-check workflow (GitHub Actions) | Public repo: free and unlimited on standard runners. Private repo: $12/month of included compute on GitHub Free (2,000 standard Linux minutes), then $0.006/minute | Only private, past the allowance |
| WordPress import workflow (site repo, manual button) | Same Actions allowance as above | Only private, past the allowance |
| GitHub Codespaces | Personal GitHub Free: 120 core-hours and 15 GB-months of storage a month | Yes, past the quota — storage accrues even while stopped |
| Cloudflare Workers (hosting) | Static files: free and unlimited requests. Worker requests: 100,000/day, then requests are refused, not billed | Only if you upgrade to Workers Paid ($5/month minimum) |
| Domain name | None | Yes — yearly registration/renewal at your registrar |
| Git LFS, GitHub Packages, AI credits | Small included amounts | Chalkline does not use them; they only bill if you turn them on |
| Google Fonts, npm packages | Free | No |

## The switch: turn the build check off

The one piece of automation Chalkline adds is the build-check workflow
(`.github/workflows/build.yml`). It runs on a standard runner, uploads
no artifacts, uses no cache, cancels superseded runs, skips
documentation-only changes, and times out after 10 minutes, so a run
costs about 1–2 minutes of compute.

- **Public repo:** it is free and unlimited. Leave it on.
- **Private repo:** it draws on your included Actions allowance. To
  switch it off entirely, set a repository variable *before* the
  workflow first runs: repo **Settings → Secrets and variables →
  Actions → Variables tab → New repository variable**, name
  `CHALKLINE_BUILD_CHECK`, value `off`. Delete the variable (or set it
  to anything else) to switch it back on. If you switch it off, do not
  make "Build check" a required status check, or pull requests will
  wait forever for a check that never runs.

The WordPress import workflow in a site repo only runs when you click
its button, so it cannot surprise you; the same private-repo allowance
applies to that one run.

## The hard backstop: $0 budgets

GitHub lets you set a monthly budget per metered product. A $0 budget
means "block usage past the free allowance instead of billing me":

**Profile picture → Settings → Billing and licensing → Budgets and
alerts.** Create a $0 budget with usage blocked for each of: Actions,
Codespaces, Packages, Git LFS, and AI credits. Turn on included-usage
alerts too, so you hear about it at 75%/90%/100% of the free allowance
instead of after.

If you have no payment method on file, GitHub already blocks metered
usage when the free quota runs out rather than billing you. Do not add
a payment method just to create a budget.

## Codespaces: the easy one to trip over

Codespaces is optional. Everything in Chalkline can be done with
GitHub's web editor (free) or on your own computer with Node and Git
(free). If you do use Codespaces, know the two meters:

- **Compute** bills while a codespace is running, including idle time
  until it times out (30 minutes by default).
- **Storage** bills for as long as a codespace *exists*, running or
  stopped, measured in GB-months: 15 GB-months is 0.5 GB kept for
  30 days, or 15 GB kept for 1 day. Deleting a codespace stops future
  storage from accruing; it does not refund the current month.

To stay at $0: push your work, then delete the codespace the same day;
set **Settings → Codespaces → Default retention period** to a small
number of days so forgotten ones delete themselves; and keep the $0
budget above. Note the retention setting only applies to codespaces
created after you change it.

## Cloudflare hosting

A Chalkline site is static files. On the Workers Free plan, requests
for static files are free and unlimited, so normal visitor traffic
does not bill you. The 100,000 requests/day limit applies to Worker
code, which a plain Chalkline site barely uses; past it, requests are
refused until midnight UTC rather than charged. Money only enters if
you deliberately upgrade to Workers Paid ($5/month minimum) or add
paid add-ons. Staying on Free is the switch.

Two free-plan limits worth knowing: 20,000 files per site version and
25 MiB per file. A Chalkline site is nowhere near either unless it has
thousands of articles or very large images.

## The domain

The one unavoidable cost is the domain name itself, paid yearly to
your registrar. Decide deliberately about auto-renew: on means you
cannot lose the name by forgetting, off means no surprise charge.
Chalkline also works on the free `workers.dev` address Cloudflare
gives you, with no domain at all.

## Things Chalkline does not use

Git LFS (images are stored as ordinary files in the repo), GitHub
Packages, Copilot/AI credits, larger Actions runners (billed even on
public repos — the workflow asks for the standard `ubuntu-latest`),
Actions artifacts and cache storage, and any database or server.
If a future feature ever needs one of these, it will be documented
here first, with a switch to keep it off.

## Where to verify

- GitHub Actions billing: https://docs.github.com/en/billing/concepts/product-billing/github-actions
- GitHub Codespaces billing: https://docs.github.com/en/billing/concepts/product-billing/github-codespaces
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
