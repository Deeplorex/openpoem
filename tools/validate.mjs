import { createHash } from "node:crypto";
import {
  lstat,
  readFile,
  readdir,
  realpath
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..");
const defaultSchemaPath = path.join(
  repoRoot,
  "schema",
  "v0.1",
  "poem-package.schema.json"
);
const defaultPoemsDir = path.join(repoRoot, "poems");

function valueType(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (Number.isInteger(value)) return "integer";
  return typeof value;
}

function resolveLocalRef(rootSchema, ref) {
  if (!ref.startsWith("#/")) {
    throw new Error(`Only local schema references are supported: ${ref}`);
  }
  return ref
    .slice(2)
    .split("/")
    .reduce(
      (value, part) =>
        value[part.replaceAll("~1", "/").replaceAll("~0", "~")],
      rootSchema
    );
}

function validateFormat(value, format) {
  if (format === "date") {
    return /^\d{4}-\d{2}-\d{2}$/.test(value);
  }
  if (format === "date-time") {
    return !Number.isNaN(Date.parse(value)) && value.includes("T");
  }
  if (format === "uri") {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  }
  return true;
}

function validateAgainstSchema(
  value,
  schema,
  rootSchema,
  pointer = "$",
  errors = []
) {
  if (schema.$ref) {
    return validateAgainstSchema(
      value,
      resolveLocalRef(rootSchema, schema.$ref),
      rootSchema,
      pointer,
      errors
    );
  }

  if ("const" in schema && value !== schema.const) {
    errors.push(`${pointer}: expected constant ${JSON.stringify(schema.const)}`);
  }

  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(
      `${pointer}: expected one of ${schema.enum.map(String).join(", ")}`
    );
  }

  if (schema.type) {
    const actual = valueType(value);
    const typeMatches =
      actual === schema.type ||
      (schema.type === "number" && actual === "integer");
    if (!typeMatches) {
      errors.push(`${pointer}: expected ${schema.type}, received ${actual}`);
      return errors;
    }
  }

  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push(`${pointer}: shorter than ${schema.minLength} characters`);
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      errors.push(`${pointer}: longer than ${schema.maxLength} characters`);
    }
    if (schema.pattern && !new RegExp(schema.pattern, "u").test(value)) {
      errors.push(`${pointer}: does not match ${schema.pattern}`);
    }
    if (schema.format && !validateFormat(value, schema.format)) {
      errors.push(`${pointer}: invalid ${schema.format}`);
    }
  }

  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push(`${pointer}: smaller than ${schema.minimum}`);
    }
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push(`${pointer}: requires at least ${schema.minItems} items`);
    }
    if (schema.uniqueItems) {
      const seen = new Set();
      for (const item of value) {
        const key = JSON.stringify(item);
        if (seen.has(key)) {
          errors.push(`${pointer}: contains duplicate items`);
          break;
        }
        seen.add(key);
      }
    }
    if (schema.items) {
      value.forEach((item, index) =>
        validateAgainstSchema(
          item,
          schema.items,
          rootSchema,
          `${pointer}[${index}]`,
          errors
        )
      );
    }
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const required of schema.required ?? []) {
      if (!(required in value)) {
        errors.push(`${pointer}: missing required property ${required}`);
      }
    }

    const properties = schema.properties ?? {};
    for (const [key, child] of Object.entries(value)) {
      if (key in properties) {
        validateAgainstSchema(
          child,
          properties[key],
          rootSchema,
          `${pointer}.${key}`,
          errors
        );
      } else if (schema.additionalProperties === false) {
        errors.push(`${pointer}: unexpected property ${key}`);
      } else if (
        schema.additionalProperties &&
        typeof schema.additionalProperties === "object"
      ) {
        validateAgainstSchema(
          child,
          schema.additionalProperties,
          rootSchema,
          `${pointer}.${key}`,
          errors
        );
      }
    }

    if (schema.propertyNames?.pattern) {
      const propertyPattern = new RegExp(schema.propertyNames.pattern, "u");
      for (const key of Object.keys(value)) {
        if (!propertyPattern.test(key)) {
          errors.push(`${pointer}: property name ${key} is not allowed`);
        }
      }
    }
  }

  return errors;
}

function collectDefinitions(pkg) {
  const definitions = new Map();
  const errors = [];

  function add(id, kind) {
    if (!id) return;
    if (definitions.has(id)) {
      errors.push(
        `duplicate stable ID ${id}: ${definitions.get(id)} and ${kind}`
      );
      return;
    }
    definitions.set(id, kind);
  }

  add(pkg.poem?.poem_id, "poem");
  for (const item of pkg.text?.witnesses ?? []) add(item.witness_id, "witness");
  for (const item of pkg.text?.lines ?? []) add(item.line_id, "text line");
  for (const item of pkg.text?.variants ?? []) add(item.variant_id, "variant");
  for (const item of pkg.sound?.modern_mandarin ?? []) add(item.audio_id, "audio");
  for (const item of pkg.sound?.historical_references ?? []) {
    add(item.audio_id, "historical audio");
  }
  for (const item of pkg.sound?.soundscapes ?? []) {
    add(item.soundscape_id, "soundscape");
  }
  for (const item of pkg.scene?.themes ?? []) add(item.theme_id, "theme");
  for (const item of pkg.interpretation?.translations ?? []) {
    add(item.translation_id, "translation");
  }
  for (const item of pkg.collation?.evidence ?? []) {
    add(item.evidence_id, "evidence");
  }
  for (const item of pkg.collation?.known_disputes ?? []) {
    add(item.dispute_id, "dispute");
  }
  for (const item of pkg.collation?.issues ?? []) add(item.issue_id, "issue");
  for (const item of pkg.assets ?? []) add(item.asset_id, "asset");
  for (const item of pkg.rights ?? []) add(item.rights_id, "rights");
  for (const item of pkg.provenance?.contributors ?? []) {
    add(item.contributor_id, "contributor");
  }
  for (const item of pkg.provenance?.sources ?? []) {
    add(item.source_id, "source");
  }

  return { definitions, errors };
}

function semanticValidation(pkg) {
  const { definitions, errors } = collectDefinitions(pkg);
  const definitionIds = new Set(definitions.keys());
  const sourceIds = new Set(
    (pkg.provenance?.sources ?? []).map((item) => item.source_id)
  );
  const rightsIds = new Set(
    (pkg.rights ?? []).map((item) => item.rights_id)
  );
  const contributorIds = new Set(
    (pkg.provenance?.contributors ?? []).map(
      (item) => item.contributor_id
    )
  );
  const lineIds = new Set(
    (pkg.text?.lines ?? []).map((item) => item.line_id)
  );
  const witnessIds = new Set(
    (pkg.text?.witnesses ?? []).map((item) => item.witness_id)
  );
  const assetIds = new Set(
    (pkg.assets ?? []).map((item) => item.asset_id)
  );

  function requireRef(id, set, label) {
    if (id && !set.has(id)) errors.push(`unresolved ${label} reference: ${id}`);
  }

  if (pkg.package_id !== pkg.poem?.poem_id) {
    errors.push("package_id must equal poem.poem_id in v0.1");
  }
  requireRef(pkg.package_rights_id, rightsIds, "package rights");
  if (
    pkg.submission?.kind === "update" &&
    pkg.submission.target_poem_id !== pkg.poem?.poem_id
  ) {
    errors.push("update submission target_poem_id must equal poem.poem_id");
  }

  requireRef(pkg.text?.base_witness_id, witnessIds, "base witness");
  for (const witness of pkg.text?.witnesses ?? []) {
    requireRef(witness.rights_id, rightsIds, "rights");
    for (const id of witness.source_refs ?? []) {
      requireRef(id, sourceIds, "source");
    }
  }
  for (const id of pkg.text?.script_review?.reviewer_contributor_ids ?? []) {
    requireRef(id, contributorIds, "contributor");
  }
  for (const variant of pkg.text?.variants ?? []) {
    requireRef(variant.line_id, lineIds, "line");
    for (const id of variant.witness_ids ?? []) {
      requireRef(id, witnessIds, "witness");
    }
  }

  for (const audio of [
    ...(pkg.sound?.modern_mandarin ?? []),
    ...(pkg.sound?.historical_references ?? [])
  ]) {
    requireRef(audio.contributor_id, contributorIds, "contributor");
    requireRef(audio.asset?.asset_id, assetIds, "asset");
    requireRef(audio.asset?.rights_id, rightsIds, "rights");
    for (const id of audio.reference_source_ids ?? []) {
      requireRef(id, sourceIds, "source");
    }
  }
  for (const soundscape of pkg.sound?.soundscapes ?? []) {
    requireRef(soundscape.asset?.asset_id, assetIds, "asset");
    requireRef(soundscape.asset?.rights_id, rightsIds, "rights");
  }

  for (const id of pkg.scene?.author_context?.source_ids ?? []) {
    requireRef(id, sourceIds, "source");
  }
  for (const note of [
    ...(pkg.interpretation?.line_notes ?? []),
    ...(pkg.interpretation?.annotations ?? [])
  ]) {
    requireRef(note.line_id, lineIds, "line");
    for (const id of note.source_ids ?? []) {
      requireRef(id, sourceIds, "source");
    }
  }
  for (const translation of pkg.interpretation?.translations ?? []) {
    requireRef(
      translation.translator_contributor_id,
      contributorIds,
      "contributor"
    );
    requireRef(translation.rights_id, rightsIds, "rights");
    for (const line of translation.lines ?? []) {
      requireRef(line.line_id, lineIds, "line");
    }
    for (const id of translation.source_ids ?? []) {
      requireRef(id, sourceIds, "source");
    }
  }

  for (const evidence of pkg.collation?.evidence ?? []) {
    requireRef(evidence.asset_id, definitionIds, "asset");
    requireRef(evidence.contributor_id, contributorIds, "contributor");
    for (const id of evidence.source_ids ?? []) {
      requireRef(id, sourceIds, "source");
    }
  }
  for (const dispute of pkg.collation?.known_disputes ?? []) {
    requireRef(dispute.asset_id, definitionIds, "asset");
    for (const id of dispute.source_ids ?? []) {
      requireRef(id, sourceIds, "source");
    }
  }
  for (const issue of pkg.collation?.issues ?? []) {
    requireRef(issue.asset_id, definitionIds, "asset");
  }

  for (const item of pkg.assets ?? []) {
    requireRef(item.rights_id, rightsIds, "rights");
  }

  const prohibitedKeys = new Set([
    "rating",
    "rating_score",
    "reputation_score",
    "platform_status",
    "publication_status",
    "recommendation_status",
    "expert_verified"
  ]);
  function scan(value, pointer = "$") {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((item, index) => scan(item, `${pointer}[${index}]`));
      return;
    }
    for (const [key, child] of Object.entries(value)) {
      if (prohibitedKeys.has(key)) {
        errors.push(`${pointer}.${key}: platform-owned field is prohibited`);
      }
      scan(child, `${pointer}.${key}`);
    }
  }
  scan(pkg);

  return { definitions, errors };
}

async function validateAssets(pkg, packageFile) {
  const errors = [];
  const packageDir = path.dirname(packageFile);
  const packageRoot = await realpath(packageDir);

  for (const asset of pkg.assets ?? []) {
    const candidate = path.resolve(packageDir, asset.path);
    if (
      candidate !== packageRoot &&
      !candidate.startsWith(`${packageRoot}${path.sep}`)
    ) {
      errors.push(`asset ${asset.asset_id}: path escapes package directory`);
      continue;
    }

    try {
      const stat = await lstat(candidate);
      if (stat.isSymbolicLink()) {
        errors.push(`asset ${asset.asset_id}: symbolic links are not allowed`);
        continue;
      }
      if (!stat.isFile()) {
        errors.push(`asset ${asset.asset_id}: path is not a regular file`);
        continue;
      }
      if (asset.byte_length && stat.size !== asset.byte_length) {
        errors.push(`asset ${asset.asset_id}: byte_length does not match`);
      }
      const bytes = await readFile(candidate);
      const digest = createHash("sha256").update(bytes).digest("hex");
      if (digest !== asset.sha256) {
        errors.push(`asset ${asset.asset_id}: sha256 does not match`);
      }
    } catch (error) {
      errors.push(`asset ${asset.asset_id}: ${error.message}`);
    }
  }

  return errors;
}

export async function validatePackage(packageFile, schemaFile = defaultSchemaPath) {
  const [schemaText, packageText] = await Promise.all([
    readFile(schemaFile, "utf8"),
    readFile(packageFile, "utf8")
  ]);
  const schema = JSON.parse(schemaText);
  const pkg = JSON.parse(packageText);
  const errors = validateAgainstSchema(pkg, schema, schema);
  errors.push(...semanticValidation(pkg).errors);
  errors.push(...(await validateAssets(pkg, packageFile)));
  return errors;
}

async function discoverPoemJson(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await discoverPoemJson(target)));
    } else if (entry.isFile() && entry.name === "poem.json") {
      files.push(target);
    }
  }
  return files;
}

async function main() {
  const requested = process.argv.slice(2);
  const files = requested.length
    ? requested.map((file) => path.resolve(file))
    : await discoverPoemJson(defaultPoemsDir);

  let failed = false;
  for (const file of files) {
    try {
      const errors = await validatePackage(file);
      if (errors.length) {
        failed = true;
        console.error(`FAIL ${path.relative(repoRoot, file)}`);
        for (const error of errors) console.error(`  - ${error}`);
      } else {
        console.log(`PASS ${path.relative(repoRoot, file)}`);
      }
    } catch (error) {
      failed = true;
      console.error(`FAIL ${path.relative(repoRoot, file)}`);
      console.error(`  - ${error.message}`);
    }
  }

  if (failed) process.exitCode = 1;
}

if (
  Array.isArray(globalThis.process?.argv) &&
  path.resolve(globalThis.process.argv[1] ?? "") === fileURLToPath(import.meta.url)
) {
  await main();
}
