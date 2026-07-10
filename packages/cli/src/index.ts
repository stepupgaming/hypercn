#!/usr/bin/env node
import { parseGlobalArgs, EXIT, out } from "./cli-common";
import { cmdSearch, cmdInfo, cmdList } from "./commands-catalog";
import { cmdInit, cmdAdd, cmdCreate, cmdCompile, cmdInspect, cmdValidate } from "./commands-project";
import { cmdParity } from "./commands-parity";
import { cmdStatus, cmdDiff, cmdAdopt, cmdEject } from "./commands-lifecycle";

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

function main(): void {
  const argv = process.argv.slice(2);
  const { args, opts } = parseGlobalArgs(argv);
  const command = args[0];
  const rest = args.slice(1);

  try {
    let code = 0;
    switch (command) {
      case "init":
        code = cmdInit(rest, opts);
        break;
      case "search":
        code = cmdSearch(rest, opts);
        break;
      case "info":
        code = cmdInfo(rest, opts);
        break;
      case "list":
        code = cmdList(opts);
        break;
      case "add":
        code = cmdAdd(rest, opts);
        break;
      case "create":
        code = cmdCreate(rest, opts);
        break;
      case "compile":
        code = cmdCompile(rest, opts);
        break;
      case "inspect":
        code = cmdInspect(rest, opts);
        break;
      case "validate":
        code = cmdValidate(rest, opts);
        break;
      case "parity":
        code = cmdParity(rest, opts);
        break;
      case "status":
        code = cmdStatus(opts);
        break;
      case "diff":
        code = cmdDiff(opts);
        break;
      case "adopt":
        code = cmdAdopt(opts);
        break;
      case "eject":
        code = cmdEject(opts);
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
        code = EXIT.INVALID_INPUT;
    }
    process.exitCode = code;
  } catch (e) {
    process.stderr.write(`error: ${(e as Error).message}\n`);
    process.exitCode = EXIT.GENERAL_FAILURE;
  }
}

void out;
main();
