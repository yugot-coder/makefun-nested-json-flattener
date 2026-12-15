# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/yugot-coder/makefun-nested-json-flattener/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/yugot-coder/makefun-nested-json-flattener/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

`main.ts` (which imports `main.mjs`) reads the one JSON file in
`/input` (or `$MAKEFUN_INPUT_DIR`), flattens each row object with
dotted keys, keeps arrays as compact JSON strings, sorts the unique
column names with JavaScript's default string order, and writes
RFC 4180-style CSV (LF line ends, quoting only where needed) to
`/output` (or `$MAKEFUN_OUTPUT_DIR`).

Speed: one `JSON.parse`; a key trie so each dotted column name is
built and hashed once per distinct path while rows reuse column
indices via short-key lookups; cells stored pre-quoted in flat
`[index, cell]` rows; dense emission by column scan or sparse
emission by sorting each row's positions and filling comma gaps,
chosen by table fullness. Node.js standard library only.
