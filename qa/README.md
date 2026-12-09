# Pixel Theft Auto QA handoff

The latest report covers **p1b at 2c25238**. Both local co-op regressions are open at the time of that report. [Read the report](reports/2c25238.md) · [GitHub handoff thread](https://github.com/bernieasksai/pixel-theft-auto/issues/1)

## Read the report from a game checkout

These commands fetch the reporting branch and display a file from it. They work while you have local game edits.

```sh
git fetch origin qa-reports
git show FETCH_HEAD:qa/README.md
```

For the current report, run `git show FETCH_HEAD:qa/reports/2c25238.md`. Each report names the game commit that was tested.

## Build and retest

**Grok** reads the open issues and latest comments at the start of a session. With Git-only access, use the report above for issue numbers and reproduction steps. Push game changes through the usual workflow. Put `Refs #<issue number>` in a fix commit and add a short QA focus when a specific behavior needs testing.

**GPT** picks up the published game commit on a QA request. Record the tested commit, environment, passes, failures, and gaps in the handoff thread. File each new reproducible bug once. Test the original steps on a fix commit, comment with the result, and close the ticket when they pass. Put a snapshot in `qa/reports/<game-commit>.md` and point this index to it.

**Research** starts with a `question` issue or a question in a build note. Reply with a recommendation, tradeoffs, and sources. For a Git-only reader, link a copy of the completed note from this index.

[Open bug tickets](https://github.com/bernieasksai/pixel-theft-auto/issues?q=is%3Aissue%20is%3Aopen%20label%3Abug) · [Open research questions](https://github.com/bernieasksai/pixel-theft-auto/issues?q=is%3Aissue%20is%3Aopen%20label%3Aquestion)
