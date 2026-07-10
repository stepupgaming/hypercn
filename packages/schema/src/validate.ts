import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const __dirname = dirname(__filename);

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
export function validateAgainstSchema(
  value: unknown,
  schema: Record<string, unknown>,
  basePath = "$",
): ValidationResult {
  const errors: ValidationIssue[] = [];
  check(value, schema, basePath, errors);
  return { valid: errors.length === 0, errors };
}

function typeOf(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

function matchesType(v: unknown, type: string): boolean {
  const t = typeOf(v);
  if (type === "number") return t === "number" && !Number.isNaN(v);
  if (type === "integer") return t === "number" && Number.isInteger(v);
  return t === type;
}

function check(value: unknown, schema: any, path: string, errors: ValidationIssue[]): void {
  if (schema.const !== undefined && value !== schema.const) {
    errors.push({ path, message: `expected const ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}` });
  }
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t: string) => matchesType(value, t))) {
      errors.push({ path, message: `expected type ${types.join("|")}, got ${typeOf(value)}` });
      return; // subsequent structural checks are meaningless
    }
  }
  if (schema.enum !== undefined && !schema.enum.includes(value)) {
    errors.push({ path, message: `value ${JSON.stringify(value)} not in enum` });
  }
  if (schema.pattern !== undefined && typeof value === "string") {
    if (!new RegExp(schema.pattern).test(value)) {
      errors.push({ path, message: `string ${JSON.stringify(value)} does not match ${schema.pattern}` });
    }
  }
  if (schema.minimum !== undefined && typeof value === "number" && value < schema.minimum) {
    errors.push({ path, message: `expected >= ${schema.minimum}` });
  }
  if (schema.maximum !== undefined && typeof value === "number" && value > schema.maximum) {
    errors.push({ path, message: `expected <= ${schema.maximum}` });
  }
  if (schema.type === "object" || typeOf(value) === "object") {
    if (typeOf(value) === "object" && value !== null) {
      const obj = value as Record<string, unknown>;
      if (Array.isArray(schema.required)) {
        for (const k of schema.required) {
          if (!(k in obj)) errors.push({ path: `${path}.${k}`, message: "required property missing" });
        }
      }
      const props = schema.properties || {};
      for (const [k, v] of Object.entries(obj)) {
        if (props[k]) check(v, props[k], `${path}.${k}`, errors);
        else if (schema.additionalProperties === false) {
          errors.push({ path: `${path}.${k}`, message: "additional property not allowed" });
        }
      }
    }
  }
  if (schema.type === "array" || typeOf(value) === "array") {
    if (Array.isArray(value)) {
      if (typeof schema.minItems === "number" && value.length < schema.minItems) {
        errors.push({ path, message: `expected >= ${schema.minItems} items` });
      }
      if (schema.items) {
        value.forEach((item, i) => check(item, schema.items, `${path}[${i}]`, errors));
      }
    }
  }
}

export function loadSchemaFile(name: string): Record<string, unknown> {
  const p = join(__dirname, "..", "schemas", name);
  return JSON.parse(readFileSync(p, "utf8")) as Record<string, unknown>;
}
