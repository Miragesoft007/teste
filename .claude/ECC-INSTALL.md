# ECC install notes

Source: https://github.com/affaan-m/ecc (plugin version 2.2.1, MIT)
Profile: `full` — all classified modules, installed for the `claude-project` target.

Equivalent upstream command:

```
./install.sh --target claude-project --profile full --enable-hooks
```

Installed into this directory: 584 skill files (292 skills), 68 agents,
94 commands, 122 rules, and 218 support scripts under `scripts/`.

## Hooks are enabled

`settings.json` registers ECC's hook runtime across `PreToolUse`,
`PostToolUse`, `PostToolUseFailure`, `SessionStart`, `SessionEnd`, `Stop`,
and `PreCompact`. These run Node scripts from `.claude/scripts/hooks/` on
every matching tool call, so they affect anyone who clones this repo.

To turn them off without uninstalling:

- Whole runtime: set `ECC_GATEGUARD=off` in the environment, or
- Individual hooks: list their ids in `ECC_DISABLED_HOOKS`
  (e.g. `pre:bash:gateguard-fact-force`), or
- Permanently: delete the `hooks` key from `settings.json`.

## No install-state record

Files were copied directly rather than by running the upstream Node
installer, so `.claude/ecc/install-state.json` was not written. Everything
works, but `ecc doctor` / `ecc repair` have no state to compare against.
To get one, re-run the upstream installer from a local clone of the repo.
