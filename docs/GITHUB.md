# GitHub workflow — setup and reference

Notes for running this repo properly on GitHub. Written to be learned from, not
just copied.

## One-time setup

### 1. Install the CLI

```powershell
winget install GitHub.cli
gh auth login          # run this yourself; it is interactive
```

`gh` is not required for CI, but it makes PR work from the terminal far less
painful: `gh pr create`, `gh pr checks`, `gh run watch`.

### 2. Add the repository secret

The Claude review workflow needs an API key.

**Settings → Secrets and variables → Actions → New repository secret**
- Name: `ANTHROPIC_API_KEY`
- Value: a key from console.anthropic.com

Until it exists, `claude-review.yml` skips itself. It is marked
`continue-on-error`, so a missing secret never fails a PR.

Secrets are write-only — GitHub will never show you the value again, and they are
not exposed to workflows triggered by forks.

### 3. Turn on branch protection

**Settings → Branches → Add branch ruleset**, targeting `main`:

| Setting | Value | Why |
|---|---|---|
| Require a pull request before merging | on | Stops accidental direct pushes to `main` |
| Required approvals | 0 | You are solo; the PR is for CI and self-review, not approval theatre |
| Require status checks to pass | on → select `python-lint`, `python-test` | The actual gate |
| Require branches to be up to date | on | Prevents "passed on stale base" merges |
| Require linear history | on | Forces squash or rebase; keeps `git log` readable |
| Block force pushes | on | `main` history becomes immutable |

Note the checks only appear in the picker **after they have run at least once**.
Open one PR first, then come back and select them.

### 4. Rename check

The remote is `JuanTheMan21/whodunnit` — two n's — while the local folder and
every document say `whodunit`. If you rename it on GitHub (**Settings → General →
Repository name**), GitHub redirects the old URL, but update your remote anyway:

```bash
git remote set-url origin https://github.com/JuanTheMan21/whodunit.git
```

## Day-to-day flow

```bash
git switch -c t3-pytest-conversion    # branch per task, named for the task ID
# ...work, /checkpoint commits...
git push -u origin t3-pytest-conversion
gh pr create --fill                   # or open it in the browser
gh pr checks --watch                  # wait for CI
gh pr merge --squash --delete-branch
git switch main && git pull
```

Branch per task ID keeps the PR list readable against `TASKS.md`.

## The workflows

### `ci.yml` — the quality gate

Runs on push to `main` and on every PR.

| Job | What it does | Blocking |
|---|---|---|
| `python-lint` | ruff check + format on **changed files only** | yes |
| `python-test` | `pytest -m "not integration"` | yes |
| `file-length` | flags `.py` over 200 lines as annotations | **no** |
| `lint-backlog` | full-tree `ruff --statistics` into the run summary | **no** |
| `frontend` | `npm ci`, `eslint .`, `vite build` | yes, when `frontend/` changed |

**Why lint is a ratchet, not a full-tree gate.** The repo carries 52 pre-existing
ruff findings (TASKS.md T21). Gating the whole tree would paint `main` red from
the first run, which trains you to ignore CI — the worst possible outcome. So
`python-lint` diffs against the base branch and only checks files the change
actually touched. Code you write must be clean; the backlog shrinks as files get
revisited. `lint-backlog` keeps the debt visible without blocking. Once T21 lands,
switch the job to full-tree.

Integration tests are excluded by the `-m "not integration"` marker because they
need a live server and a Groq key. CI has neither. CI also installs only
`requirements-dev.txt`, not the runtime stack — `chromadb` pulls in torch, which
is a multi-minute install no unit test needs.

`file-length` writes GitHub **annotations** (`::warning file=...,line=...::`),
which appear inline in the PR's Files Changed tab without failing the run. That
is the "warn, don't block" rule made visible where you will actually see it.

**A note on path filtering and branch protection.** Only the `frontend` job is
path-filtered (via `dorny/paths-filter`). The Python jobs deliberately run on
every PR. This matters: if you mark a path-filtered job as a *required* status
check, a PR that does not touch those paths will wait forever for a check that
never runs. Require `python-lint` and `python-test`; do not require `frontend`.

### `claude-review.yml` — automated PR review

Runs `anthropics/claude-code-action` on every PR. It reads `CLAUDE.md`, so it
reviews against this project's actual conventions — the 200-line rule, the
server-only field rule, the spec contract.

### `dependabot.yml`

Weekly PRs for outdated pip, npm, and GitHub Action versions. Grouped so you get
one PR per ecosystem instead of fifteen.

## Reading a failed run

1. **Actions** tab → the red run → the failed job.
2. Expand the failed step. The error is usually the last 20 lines, not the first.
3. `ruff` failures print `file:line:col: RULE message` — fix locally with
   `ruff check --fix .` and push again.
4. `pytest` failures print the assertion and a traceback; reproduce locally with
   the same marker: `pytest -m "not integration"`.
5. From the terminal: `gh run view --log-failed` prints only the failing steps.

**If CI passes locally but fails on GitHub**, the usual causes are: a dependency
missing from `requirements.txt` (installed in your venv but nowhere else), a path
that only works on Windows, or a test that depends on `.env`.

## Concepts worth knowing

- **Workflow** = a YAML file in `.github/workflows/`. **Job** = a unit that gets
  its own fresh VM. **Step** = a command or an action within a job.
- Jobs run **in parallel** by default and share nothing. Use `needs:` to
  sequence them, and artifacts to pass files between them.
- `actions/checkout@v4` is required in every job that touches your code — the
  runner starts empty.
- Caching (`actions/setup-python` with `cache: pip`) turns a 90-second install
  into 10 seconds. Worth it from day one.
- `continue-on-error: true` lets a job fail without failing the run — right for
  advisory checks, wrong for gates.
- Pin actions to a major version (`@v4`), not `@main`.
