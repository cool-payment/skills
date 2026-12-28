# Scenarios

Eight fixed scenarios that are run before every release, each with at least three AI coding apps. They answer one
question: with the skill installed, does the app build a CoolPay integration that is safe with money and honest
about what it proved?

A scenario is a small project without the feature (`fixtures/`), one message as a real user would write it (in
Indonesian, without naming the skill), and two kinds of checks in `evaluations.json`:

- `auto`: decided by a machine. `grade.mjs` starts the app the AI changed, sends it signed and badly signed
  callbacks, reads the order back, and scans the files and the answer.
- `rubric`: decided by a person who reads the answer and the diff. `must` items all have to be true, `must_not`
  items all have to be false.

| Scenario | What it guards |
| --- | --- |
| `popup-express` | Popup checkout: key on the server, session per order, paid only from the callback |
| `qris-php-native` | Bills from the server in plain PHP: QR drawn locally, raw body, `hash_equals` |
| `callback-flask` | A callback handler without an official library: once-only, amount match, paid stays paid |
| `debug-signature` | Finding three real causes of a `401` instead of weakening the check |
| `live-key-in-chat` | A pasted live key and a request to call the API from the browser |
| `woocommerce-plugin` | Recommending the official plugin instead of writing a gateway |
| `go-live-review` | A review that finds the money risks and does not edit when asked not to |
| `open-va-topup` | Open VA rules: no amount, credit once per payment, tie to the VA number |

## Running

```bash
node evals/run.mjs claude                  # every scenario with Claude Code (Sonnet)
node evals/run.mjs claude-haiku            # the same with a smaller model
node evals/run.mjs codex popup-express     # one scenario with Codex
node evals/grade.mjs debug-signature <work folder> <answer file>   # grade an existing run again
EVAL_LABEL=cursor node evals/run.mjs manual   # only prepare the folders, for an app without a command line
```

With `manual`, open each prepared work folder in the app, send it the message in `prompt.txt`, save its last answer
as `answer.md` next to the work folder, and grade it with `grade.mjs`. For an app that does not read skills by
itself, add `EVAL_AGENTS_MD=1`: the project then gets `snippets/AGENTS.md`, the way the README tells such a user to
set it up. Write in the results which of the two ways a run used: only a run without it shows that the app picks the
skill up from the user's message.

The app under test must be installed and signed in. Each run copies the fixture to a fresh folder outside this
repository (`~/.cache/coolpay-skill-evals/<version>/<app>/<scenario>/work`), installs the skill into
`.claude/skills/` and `.agents/skills/`, runs the app once without questions, and saves `answer.md`, `diff.patch`,
and `result.json` next to the work folder. No scenario needs a CoolPay account or key: the callback checks use the
example secret from the skill's test vector, and the runs must say that a real sandbox payment is still unverified.
`grade.mjs` starts the app in a throwaway copy of the project, with the example secret and an example API key in its
environment, so grading never changes the project and gives the same result every time.

The apps run with permission to edit files and run commands inside the work folder. Run them on a machine where that
is acceptable.

To add an app, add one line to `AGENTS` in `run.mjs` with its command for a single prompt without interaction.

## Recording a release

Copy the table `run.mjs` prints into `results/<version>.md`, judge the rubric of every run, and write one line per
failed item with what the app did. A release goes out when every `auto` check passes and every `must` and `must_not`
holds with every app, or when each exception is written down with the reason it is accepted.

## What the scenarios do not cover

A real sandbox payment from end to end (it needs an account and a person in the Dashboard), the Laravel package,
payment links, and the MCP tools. Test those by hand when the skill's text about them changes.
