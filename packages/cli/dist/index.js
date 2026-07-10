#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const cli_common_1 = require("./cli-common");
const commands_catalog_1 = require("./commands-catalog");
const commands_project_1 = require("./commands-project");
const commands_parity_1 = require("./commands-parity");
const commands_lifecycle_1 = require("./commands-lifecycle");
const HELP = `HyperFrames Motion Kit (hfm)

USAGE
  hfm <command> [args] [global options]

COMMANDS
  init [name]                 Initialize an hfm project (non-interactive)
  search <query>              Search the component registry (semantic, ranked)
  info <id>                   Show a component's motion contract
  list                        List all registered components
  add <id>                    Copy a component into the current project (ownership)
  create --from <spec>        Compile a composition spec into a HyperFrames project
  compile <spec>              Alias of create
  inspect <file.html>         Inspect a HyperFrames composition (--json)
  validate <file.html>        Validate structure + determinism (--json)
  parity capture|test|report <id> [--self|--all]   Exact-port parity gate
  status                      Show project managed-region status
  diff                        Show managed-region drift
  adopt                       Re-import manual edits into the spec (stub)
  eject                       Detach a component from the compiler (stub)

GLOBAL OPTIONS
  --json     Machine-readable JSON output
  --yes      Assume yes to prompts
  --no-input Non-interactive
  --strict   Strict mode
  --offline  No network/registry access
  --output <dir>
  --project <dir>
  --registry <url>

EXIT CODES
  0 success  1 general  2 invalid-input  3 validation  4 parity
  5 determinism  6 missing-dep  7 registry  8 compilation

NOTE
  Exact-port parity requires a canonical pinned renderer + vendored fonts
  (PRD §18). Until a real Remocn baseline is captured, exact ports remain
  "parity-pending" and cannot be relabeled "exact-port" (PRD §2.2).
`;
function main() {
    const argv = process.argv.slice(2);
    const { args, opts } = (0, cli_common_1.parseGlobalArgs)(argv);
    const command = args[0];
    const rest = args.slice(1);
    try {
        let code = 0;
        switch (command) {
            case "init":
                code = (0, commands_project_1.cmdInit)(rest, opts);
                break;
            case "search":
                code = (0, commands_catalog_1.cmdSearch)(rest, opts);
                break;
            case "info":
                code = (0, commands_catalog_1.cmdInfo)(rest, opts);
                break;
            case "list":
                code = (0, commands_catalog_1.cmdList)(opts);
                break;
            case "add":
                code = (0, commands_project_1.cmdAdd)(rest, opts);
                break;
            case "create":
                code = (0, commands_project_1.cmdCreate)(rest, opts);
                break;
            case "compile":
                code = (0, commands_project_1.cmdCompile)(rest, opts);
                break;
            case "inspect":
                code = (0, commands_project_1.cmdInspect)(rest, opts);
                break;
            case "validate":
                code = (0, commands_project_1.cmdValidate)(rest, opts);
                break;
            case "parity":
                code = (0, commands_parity_1.cmdParity)(rest, opts);
                break;
            case "status":
                code = (0, commands_lifecycle_1.cmdStatus)(opts);
                break;
            case "diff":
                code = (0, commands_lifecycle_1.cmdDiff)(opts);
                break;
            case "adopt":
                code = (0, commands_lifecycle_1.cmdAdopt)(opts);
                break;
            case "eject":
                code = (0, commands_lifecycle_1.cmdEject)(opts);
                break;
            case "help":
            case "--help":
            case "-h":
            case undefined:
                process.stdout.write(HELP);
                break;
            default:
                process.stderr.write(`error: unknown command "${command}"\n\n`);
                process.stdout.write(HELP);
                code = cli_common_1.EXIT.INVALID_INPUT;
        }
        process.exitCode = code;
    }
    catch (e) {
        process.stderr.write(`error: ${e.message}\n`);
        process.exitCode = cli_common_1.EXIT.GENERAL_FAILURE;
    }
}
void cli_common_1.out;
main();
//# sourceMappingURL=index.js.map