# Maintaining this repository

The skill has two kinds of content. Keep them apart.

| Content | Where | How it changes |
| --- | --- | --- |
| Working guidance, written by hand, in English | `skills/coolpay/SKILL.md`, `skills/coolpay/references/*.md` | Edit it, then run the checks |
| Official docs, generated, in Indonesian | `skills/coolpay/references/docs/` | Never by hand. `npm run docs:sync` copies them from the site |

The hand-written pages say how to work. Field names, numbers, and limits belong to the docs. When a hand-written
page repeats a fact from the docs, add the docs sentence it relies on to `scripts/facts.json`, so the check fails the
day the docs change that sentence.

## Commands

```bash
npm run validate     # format, size, links, bundled docs untouched, facts, test vector, versions, no credentials
npm run docs:check   # are the bundled docs and the pinned API contract still what the site serves?
npm run docs:sync    # copy the docs and the contract again
npm run pack         # build dist/coolpay-<version>.tar.gz and the site catalogue that points at it
npm run site:check   # does coolpay.id's catalogue point at this version, and does the file match its digest?
```

None of them needs a dependency. Node.js 20 or later.

## Releasing

1. `npm run docs:sync`, read the diff, and bring the hand-written pages in line with it.
2. Run the scenarios in `evals/` with at least three AI coding apps and record the result (see `evals/README.md`).
3. Set the new version in `skills/coolpay/SKILL.md` (`metadata.version`), `.claude-plugin/plugin.json`,
   `evals/evaluations.json`, and add its entry to `CHANGELOG.md`. `npm run validate` checks they agree.
4. Commit, tag `v<version>`, push.
5. `npm run pack`, then create the GitHub release `v<version>` with `dist/coolpay-<version>.tar.gz` attached under
   that exact name.
6. Put `dist/index.json` in the site's repository as `public/.well-known/agent-skills/index.json` and release the
   site. `npm run site:check` must then pass. This is what makes `npx skills add coolpay.id` install the new version:
   the catalogue pins the archive by its sha256, so an installer refuses any other file.

## Writing rules

- Guidance for the AI in English. Text a merchant reads (the README, the changelog) in Indonesian, with "Anda".
- No long dashes. Use a comma, a colon, or a full stop.
- No real key or callback secret anywhere, also not in tests or recorded runs.
- Do not name CoolPay's payment partners.
- The skill ships no script that runs on a user's machine.

## Weekly check

`.github/workflows/drift-watch.yml` runs `npm run docs:check` and `npm run site:check` every Monday and opens an
issue when the site or the API contract moved ahead of the skill, or when the site's catalogue no longer points at
this version. GitHub pauses scheduled workflows in a repository with no activity for 60
days: re-enable it from the Actions tab if that happens.
