"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadRegistry = loadRegistry;
exports.findEntry = findEntry;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const REGISTRY_ROOT = (0, node_path_1.join)(__dirname, "..", "..", "..", "registry");
/**
 * Load all registry entries by walking registry/<category>/<id>/motion-contract.json.
 * The CLI does NOT require a server: it reads local registry files (PRD §15.4).
 */
function loadRegistry() {
    const entries = [];
    if (!(0, node_fs_1.existsSync)(REGISTRY_ROOT))
        return entries;
    for (const category of (0, node_fs_1.readdirSync)(REGISTRY_ROOT)) {
        const catDir = (0, node_path_1.join)(REGISTRY_ROOT, category);
        if (!(0, node_fs_1.statSync)(catDir).isDirectory())
            continue;
        for (const id of (0, node_fs_1.readdirSync)(catDir)) {
            const dir = (0, node_path_1.join)(catDir, id);
            const contractPath = (0, node_path_1.join)(dir, "motion-contract.json");
            if (!(0, node_fs_1.existsSync)(contractPath))
                continue;
            try {
                const contract = JSON.parse((0, node_fs_1.readFileSync)(contractPath, "utf8"));
                entries.push({ id, contract, dir, category });
            }
            catch {
                // skip malformed contracts
            }
        }
    }
    return entries;
}
function findEntry(id) {
    return loadRegistry().find((e) => e.id === id);
}
//# sourceMappingURL=registry.js.map