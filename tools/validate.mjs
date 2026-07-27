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
const schemaPaths = new Map([
  [
    "0.1.0",
    path.join(repoRoot, "schema", "v0.1", "poem-package.schema.json")
  ],
  [
    "0.2.0",
    path.join(repoRoot, "schema", "v0.2", "poem-package.schema.json")
  ]
]);
const defaultPoemsDir = path.join(repoRoot, "poems");
const defaultPromptTemplatesDir = path.join(
  repoRoot,
  "templates",
  "theme-prompt-package-v1"
);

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
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push(`${pointer}: greater than ${schema.maximum}`);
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
  for (const theme of pkg.scene?.themes ?? []) {
    const promptPackage = theme.prompt_package;
    if (!promptPackage) continue;
    add(promptPackage.prompt_package_id, "theme prompt package");
    for (const segment of promptPackage.semantic_segments ?? []) {
      add(segment.segment_id, "theme semantic segment");
    }
    for (const prompt of [
      ...(promptPackage.image_prompts ?? []),
      ...(promptPackage.soundscape_prompts ?? [])
    ]) {
      add(prompt.prompt_id, "theme generation prompt");
    }
  }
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
  const assetsById = new Map(
    (pkg.assets ?? []).map((item) => [item.asset_id, item])
  );
  const soundscapeIds = new Set(
    (pkg.sound?.soundscapes ?? []).map((item) => item.soundscape_id)
  );
  const promptPackageIds = new Set();
  const promptIds = new Set();
  const promptKinds = new Map();
  const linesById = new Map(
    (pkg.text?.lines ?? []).map((item) => [item.line_id, item])
  );

  function requireRef(id, set, label) {
    if (id && !set.has(id)) errors.push(`unresolved ${label} reference: ${id}`);
  }

  if (pkg.package_id !== pkg.poem?.poem_id) {
    errors.push("package_id must equal poem.poem_id");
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
  for (const theme of pkg.scene?.themes ?? []) {
    for (const id of theme.background_asset_ids ?? []) {
      requireRef(id, assetIds, "background asset");
      if (assetsById.get(id)?.kind !== "image") {
        errors.push(`theme ${theme.theme_id}: background asset ${id} must be image`);
      }
    }
    for (const id of theme.soundscape_ids ?? []) {
      requireRef(id, soundscapeIds, "soundscape");
    }
    if (theme.reduced_motion?.static_asset_id) {
      const id = theme.reduced_motion.static_asset_id;
      requireRef(id, assetIds, "reduced-motion asset");
      if (assetsById.get(id)?.kind !== "image") {
        errors.push(
          `theme ${theme.theme_id}: reduced-motion asset ${id} must be image`
        );
      }
    }
    const promptPackage = theme.prompt_package;
    if (!promptPackage) continue;
    promptPackageIds.add(promptPackage.prompt_package_id);
    const promptSourceLineIds = new Set(promptPackage.source_line_ids ?? []);
    const segmentedLineIds = new Set();
    for (const id of promptPackage.source_line_ids ?? []) {
      requireRef(id, lineIds, "theme prompt source line");
    }
    const segmentsById = new Map();
    for (const segment of promptPackage.semantic_segments ?? []) {
      segmentsById.set(segment.segment_id, segment);
      for (const id of segment.line_ids ?? []) {
        requireRef(id, lineIds, "theme semantic segment line");
        if (!promptSourceLineIds.has(id)) {
          errors.push(
            `theme ${theme.theme_id}: semantic segment line ${id} is not declared in prompt source_line_ids`
          );
        }
        segmentedLineIds.add(id);
      }
    }
    for (const id of promptSourceLineIds) {
      if (!segmentedLineIds.has(id)) {
        errors.push(
          `theme ${theme.theme_id}: prompt source line ${id} has no semantic segment`
        );
      }
    }
    const groundingEvidence = promptGroundingEvidence(pkg, theme);
    const validatePromptGrounding = (prompt, kind) => {
      const selectedSegmentLineIds = new Set();
      for (const id of prompt.source_segment_ids ?? []) {
        const segment = segmentsById.get(id);
        if (!segment) {
          errors.push(
            `theme ${theme.theme_id}: ${kind} prompt ${prompt.prompt_id} has unresolved source segment ${id}`
          );
          continue;
        }
        for (const lineId of segment.line_ids ?? []) {
          selectedSegmentLineIds.add(lineId);
        }
      }
      for (const id of prompt.source_line_ids ?? []) {
        requireRef(id, lineIds, `${kind} prompt source line`);
        if (!promptSourceLineIds.has(id)) {
          errors.push(
            `theme ${theme.theme_id}: ${kind} prompt ${prompt.prompt_id} line ${id} is not declared in prompt source_line_ids`
          );
        }
        if (!selectedSegmentLineIds.has(id)) {
          errors.push(
            `theme ${theme.theme_id}: ${kind} prompt ${prompt.prompt_id} line ${id} is not covered by its source segments`
          );
        }
      }
      const normalizedPrompt = normalizeGroundingText(prompt.prompt);
      const normalizedNote = normalizeGroundingText(prompt.grounding_note);
      for (const anchor of prompt.content_anchors ?? []) {
        const normalizedAnchor = normalizeGroundingText(anchor);
        if (
          normalizedAnchor.length < 2 ||
          !groundingEvidence.some(
            (item) =>
              item.includes(normalizedAnchor) ||
              normalizedAnchor.includes(item)
          )
        ) {
          errors.push(
            `theme ${theme.theme_id}: ${kind} prompt ${prompt.prompt_id} anchor is not grounded in poem evidence: ${anchor}`
          );
        }
        if (!normalizedPrompt.includes(normalizedAnchor)) {
          errors.push(
            `theme ${theme.theme_id}: ${kind} prompt ${prompt.prompt_id} does not use content anchor: ${anchor}`
          );
        }
        if (!normalizedNote.includes(normalizedAnchor)) {
          errors.push(
            `theme ${theme.theme_id}: ${kind} prompt ${prompt.prompt_id} grounding_note does not explain anchor: ${anchor}`
          );
        }
      }
      if (
        kind === "image" &&
        normalizeGroundingText(prompt.prompt).length < 120
      ) {
        errors.push(
          `theme ${theme.theme_id}: image prompt ${prompt.prompt_id} is too short for a production brief`
        );
      }
      if (
        kind === "soundscape" &&
        normalizeGroundingText(prompt.prompt).length < 80
      ) {
        errors.push(
          `theme ${theme.theme_id}: soundscape prompt ${prompt.prompt_id} is too short for a production brief`
        );
      }
      if (
        (prompt.source_line_ids ?? []).some(
          (id) => !linesById.has(id)
        )
      ) {
        errors.push(
          `theme ${theme.theme_id}: ${kind} prompt ${prompt.prompt_id} has unavailable source text`
        );
      }
    };
    for (const prompt of promptPackage.image_prompts ?? []) {
      promptIds.add(prompt.prompt_id);
      promptKinds.set(prompt.prompt_id, "image");
      validatePromptGrounding(prompt, "image");
      if (prompt.output_asset_id) {
        requireRef(prompt.output_asset_id, assetIds, "generated output asset");
        if (assetsById.get(prompt.output_asset_id)?.kind !== "image") {
          errors.push(
            `theme ${theme.theme_id}: image prompt ${prompt.prompt_id} output must be image`
          );
        }
      }
    }
    for (const prompt of promptPackage.soundscape_prompts ?? []) {
      promptIds.add(prompt.prompt_id);
      promptKinds.set(prompt.prompt_id, "audio");
      validatePromptGrounding(prompt, "soundscape");
      if (prompt.output_asset_id) {
        requireRef(prompt.output_asset_id, assetIds, "generated output asset");
        if (assetsById.get(prompt.output_asset_id)?.kind !== "audio") {
          errors.push(
            `theme ${theme.theme_id}: soundscape prompt ${prompt.prompt_id} output must be audio`
          );
        }
      }
    }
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
    if (!item.ai_generation) continue;
    requireRef(
      item.ai_generation.prompt_package_id,
      promptPackageIds,
      "theme prompt package"
    );
    requireRef(item.ai_generation.prompt_id, promptIds, "generation prompt");
    const expectedKind = promptKinds.get(item.ai_generation.prompt_id);
    if (expectedKind && item.kind !== expectedKind) {
      errors.push(
        `asset ${item.asset_id}: generation prompt expects ${expectedKind} output`
      );
    }
    for (const id of item.ai_generation.input_asset_ids ?? []) {
      requireRef(id, assetIds, "generation input asset");
    }
    if (item.ai_generation.output_sha256 !== item.sha256) {
      errors.push(
        `asset ${item.asset_id}: ai_generation.output_sha256 must match sha256`
      );
    }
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

function normalizeGroundingText(value) {
  return typeof value === "string"
    ? value
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[\p{P}\p{S}\s]/gu, "")
    : "";
}

function promptGroundingEvidence(pkg, theme) {
  const values = [
    pkg.poem?.title,
    pkg.poem?.author?.name,
    pkg.poem?.author?.dynasty,
    ...(pkg.text?.lines ?? []).flatMap((line) => [
      line.zh_hans,
      line.zh_hant
    ]),
    pkg.interpretation?.short_summary,
    ...(pkg.interpretation?.line_notes ?? []).map((note) => note.text),
    ...(pkg.interpretation?.annotations ?? []).map((note) => note.text),
    ...(pkg.interpretation?.key_images ?? []),
    pkg.interpretation?.why_it_matters_today,
    pkg.scene?.author_context?.time,
    pkg.scene?.author_context?.place,
    pkg.scene?.author_context?.life_stage,
    pkg.scene?.author_context?.event,
    pkg.scene?.mood_interpretation,
    theme.name,
    theme.interpretation_note,
    ...(theme.tags ?? []),
    ...(theme.palette ?? [])
  ];
  return values
    .map(normalizeGroundingText)
    .filter((value) => value.length >= 2);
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

export async function validatePackage(packageFile, schemaFile) {
  const packageText = await readFile(packageFile, "utf8");
  const pkg = JSON.parse(packageText);
  const selectedSchema =
    schemaFile ?? schemaPaths.get(pkg.schema_version);
  if (!selectedSchema) {
    return [`unsupported schema_version: ${String(pkg.schema_version)}`];
  }
  const schema = JSON.parse(await readFile(selectedSchema, "utf8"));
  const errors = validateAgainstSchema(pkg, schema, schema);
  errors.push(...semanticValidation(pkg).errors);
  errors.push(...(await validateAssets(pkg, packageFile)));
  return errors;
}

export async function validateThemePromptPackage(promptFile) {
  const schema = JSON.parse(
    await readFile(schemaPaths.get("0.2.0"), "utf8")
  );
  const promptPackage = JSON.parse(await readFile(promptFile, "utf8"));
  return validateAgainstSchema(
    promptPackage,
    schema.$defs.theme_prompt_package_v1,
    schema
  );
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
  const requestedFiles = requested.map((file) => path.resolve(file));
  const poemFiles = requested.length
    ? requestedFiles.filter(
        (file) => !file.startsWith(`${defaultPromptTemplatesDir}${path.sep}`)
      )
    : await discoverPoemJson(defaultPoemsDir);
  const promptFiles = requested.length
    ? requestedFiles.filter((file) =>
        file.startsWith(`${defaultPromptTemplatesDir}${path.sep}`)
      )
    : (await readdir(defaultPromptTemplatesDir, { withFileTypes: true }))
        .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
        .map((entry) => path.join(defaultPromptTemplatesDir, entry.name));

  let failed = false;
  for (const file of poemFiles) {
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
  for (const file of promptFiles) {
    try {
      const errors = await validateThemePromptPackage(file);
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
