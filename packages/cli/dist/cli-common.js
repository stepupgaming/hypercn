"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EXIT = void 0;
exports.parseGlobalArgs = parseGlobalArgs;
exports.out = out;
/** Exit-code contract (PRD §31.3). */
exports.EXIT = {
    SUCCESS: 0,
    GENERAL_FAILURE: 1,
    INVALID_INPUT: 2,
    VALIDATION_FAILURE: 3,
    PARITY_FAILURE: 4,
    DETERMINISM_FAILURE: 5,
    MISSING_DEPENDENCY: 6,
    REGISTRY_FAILURE: 7,
    COMPILATION_FAILURE: 8,
};
function parseGlobalArgs(argv) {
    const opts = {
        json: false,
        yes: false,
        noInput: false,
        strict: false,
        offline: false,
    };
    const positional = [];
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--json")
            opts.json = true;
        else if (a === "--yes")
            opts.yes = true;
        else if (a === "--no-input")
            opts.noInput = true;
        else if (a === "--strict")
            opts.strict = true;
        else if (a === "--offline")
            opts.offline = true;
        else if (a === "--output")
            opts.output = argv[++i];
        else if (a === "--project")
            opts.project = argv[++i];
        else if (a === "--registry")
            opts.registry = argv[++i];
        else if (a === "--from")
            opts.from = argv[++i];
        else
            positional.push(a);
    }
    return { args: positional, opts };
}
function out(data, opts) {
    if (opts.json) {
        process.stdout.write(JSON.stringify(data, null, 2) + "\n");
    }
    else if (typeof data === "string") {
        process.stdout.write(data + "\n");
    }
    else {
        process.stdout.write(JSON.stringify(data, null, 2) + "\n");
    }
}
//# sourceMappingURL=cli-common.js.map