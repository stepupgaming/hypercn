export interface ValidationIssue {
    path: string;
    message: string;
}
export interface ValidationResult {
    valid: boolean;
    errors: ValidationIssue[];
}
/**
 * Minimal, dependency-free JSON-Schema (draft-07 subset) validator.
 *
 * Supports the subset we actually use: type, required, properties,
 * additionalProperties, const, enum, pattern, minimum/maximum, minItems,
 * items (object/array), and array-of-types for `type`. This is enough to
 * validate composition specs, motion contracts, and parity manifests without
 * pulling in Ajv for a CLI that must run offline (PRD §15.4).
 */
export declare function validateAgainstSchema(value: unknown, schema: Record<string, unknown>, basePath?: string): ValidationResult;
export declare function loadSchemaFile(name: string): Record<string, unknown>;
//# sourceMappingURL=validate.d.ts.map