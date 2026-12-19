# AutoCR

AutoCR is a static web app for analyzing and reviewing data associated with RetroAchievements achievement sets, such as trigger logic for achievements, leaderboards, and rich presence.

## Requirements

- [Bun](https://bun.sh/)

## Install

The first step is to install the dependencies:

```shell
bun install
```

## Run locally

Start the dev server with hot reload:

```shell
bun dev
```

Open http://localhost:3000.

## Local Checks

[oxfmt](https://oxc.rs/docs/guide/usage/formatter) handles formatting and [oxlint](https://oxc.rs/docs/guide/usage/linter) handles linting. [bun check](https://bun.sh/docs/runtime/check) checks JavaScript types using _tsconfig.json_. [bun test](https://bun.sh/docs/test) powers AutoCR's test suite. Test files live beside the code they cover. The fixtures those tests load live in _test/fixtures/_.

```shell
bun run format    # autoformat all files
bun run lint:fix  # apply linting autofixes
bun run typecheck # check types
bun run test      # run every test file
```

### Title case benchmark

In `test/fixtures/titlecase-reference.json`, there are 10,000 randomly sampled (real) achievement titles with the
reference casing from [titlecaseconverter.com](https://titlecaseconverter.com/?style=CMOS) (Chicago, keep all caps).
The benchmark can be used to verify changes in the word lists or rules in `js/titlecase.js`:

```shell
bun run benchmark:titlecase            # accuracy, false positives, misses
bun run benchmark:titlecase --verbose  # also lists every disagreement
```

Note: There are certain edge cases where the reference output is questionable and not following the rules posted on
titlecaseconverter.com.

## Deployment

Commits to `main` automatically build AutoCR and deploy it to https://autocr.retroachievements.org as a Cloudflare Worker (see _wrangler.jsonc_ and _.github/workflows/deploy.yml_). The deploy needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.

## Contributing

Please see our [Contribution Guidelines](docs/CONTRIBUTING.md).

## License

AutoCR is open-sourced software licensed under the [MIT License](LICENSE).
