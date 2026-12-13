# Contribution Guide

Read this guide before opening an issue or pull request.

## AI/LLM usage

If you use AI tools (Claude Code, Cursor, Copilot, etc.), follow our [AI/LLM Contribution Policy](AI_POLICY.md).

## Before filing an issue

- Reproduce the problem to make sure it was not a one-off problem.
- Include the game ID, local files, trigger logic, and/or code notes needed to reproduce the issue.
- Check existing issues and pull requests to avoid duplicating work.

## Before opening a pull request

- **Check scope and usefulness.** Consider whether a new feature or feedback rule helps other achievement developers and code reviewers. AutoCR feedback is advisory, not a strict validator, and should avoid false positives on valid sets.
- **Keep pull requests focused.** Submit one bug fix or feature per pull request.
- **Keep commit history clean.** Make each commit meaningful, and squash noisy work-in-progress commits before submitting.
- **Add tests.** Include or update tests for bug fixes and new behavior.
- **Verify changes locally.** Run the local checks and test UI or feedback changes in a browser before submitting.
- **Update documentation.** Keep [README.md](../README.md) and relevant docs current when setup steps, commands, or user-visible behavior change.

## Checks and conventions

See [README.md](../README.md) for local setup, available scripts, and middleware instructions.

- **Formatting, linting, types, and tests:** Run `bun run format`, `bun run lint`, `bun run typecheck`, and `bun run test` (see `package.json` for all scripts). CI runs these checks on every pull request, and `bun install` sets up a pre-commit hook that runs them automatically.
- **Emulator and toolkit parity:** Keep console memory regions, trigger parsing, and code note behavior aligned with `rcheevos` and `RAIntegration` where applicable.
