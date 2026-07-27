import assert from "node:assert/strict";
import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  validatePackage,
  validateThemePromptPackage
} from "../tools/validate.mjs";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const legacyPackagePath = path.join(
  repoRoot,
  "poems",
  "tang",
  "dufu",
  "denggao",
  "poem.json"
);
const promptTemplatePath = path.join(
  repoRoot,
  "templates",
  "theme-prompt-package-v1",
  "dingfengbo.json"
);

async function discoverPoemFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await discoverPoemFiles(target)));
    } else if (entry.isFile() && entry.name === "poem.json") {
      files.push(target);
    }
  }
  return files.sort();
}

test("keeps ROPP 0.1 packages valid", async () => {
  const legacyPackage = JSON.parse(
    await readFile(legacyPackagePath, "utf8")
  );
  legacyPackage.schema_version = "0.1.0";
  legacyPackage.package_version = "0.1.0";
  for (const theme of legacyPackage.scene?.themes ?? []) {
    delete theme.prompt_package;
    delete theme.background_asset_ids;
    delete theme.soundscape_ids;
    delete theme.scene_parameters;
    delete theme.reduced_motion;
  }

  const directory = await mkdtemp(path.join(tmpdir(), "openpoem-v01-"));
  const packageFile = path.join(directory, "poem.json");
  try {
    await writeFile(packageFile, JSON.stringify(legacyPackage), "utf8");
    assert.deepEqual(await validatePackage(packageFile), []);
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test("validates the Theme Prompt Package v1 template", async () => {
  assert.deepEqual(await validateThemePromptPackage(promptTemplatePath), []);
});

test("embeds Theme Prompt Package v1 in a ROPP 0.2 theme", async () => {
  const [legacyText, promptText] = await Promise.all([
    readFile(legacyPackagePath, "utf8"),
    readFile(promptTemplatePath, "utf8")
  ]);
  const poemPackage = JSON.parse(legacyText);
  const promptPackage = JSON.parse(promptText);
  promptPackage.source_line_ids = ["l01"];
  promptPackage.semantic_segments = [
    {
      ...promptPackage.semantic_segments[0],
      line_ids: ["l01"]
    }
  ];
  poemPackage.schema_version = "0.2.0";
  poemPackage.package_version = "0.2.0";
  poemPackage.scene = {
    ...(poemPackage.scene ?? {}),
    themes: [
      {
        theme_id: "theme-high-autumn-river",
        name: "高秋江峡",
        expression_label: "现代艺术化意境设计",
        recommended_script: "zh-Hant",
        motion_levels: ["text-only", "low-motion", "immersive"],
        prompt_package: promptPackage
      }
    ]
  };

  const directory = await mkdtemp(path.join(tmpdir(), "openpoem-v02-"));
  const packageFile = path.join(directory, "poem.json");
  try {
    await writeFile(packageFile, JSON.stringify(poemPackage), "utf8");
    assert.deepEqual(await validatePackage(packageFile), []);
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test("keeps all 32 starter poems production-complete for ROPP 0.2", async () => {
  const poemFiles = await discoverPoemFiles(path.join(repoRoot, "poems"));
  assert.equal(poemFiles.length, 32);

  for (const poemFile of poemFiles) {
    const pkg = JSON.parse(await readFile(poemFile, "utf8"));
    assert.equal(pkg.schema_version, "0.2.0", poemFile);
    assert.equal(pkg.package_version, "0.2.0", poemFile);
    assert.equal(pkg.scene?.themes?.length, 1, poemFile);

    const promptPackage = pkg.scene.themes[0].prompt_package;
    assert.equal(promptPackage?.prompt_package_version, "1.0.0", poemFile);
    assert.equal(promptPackage?.generation_policy?.mode, "offline-candidate-only");
    assert.equal(
      promptPackage?.generation_policy?.human_review_required,
      true,
      poemFile
    );
    assert.equal(
      promptPackage?.generation_policy?.runtime_generation_allowed,
      false,
      poemFile
    );
    assert.equal(
      promptPackage?.generation_policy?.automatic_publication_allowed,
      false,
      poemFile
    );

    const expectedSourceLines = pkg.text.lines
      .filter((line) => line.display_note !== "小序")
      .map((line) => line.line_id)
      .sort();
    assert.deepEqual(
      [...promptPackage.source_line_ids].sort(),
      expectedSourceLines,
      poemFile
    );
    const segmentedLines = new Set(
      promptPackage.semantic_segments.flatMap((segment) => segment.line_ids)
    );
    assert.deepEqual([...segmentedLines].sort(), expectedSourceLines, poemFile);
    assert.deepEqual(
      promptPackage.image_prompts.map((prompt) => prompt.purpose).sort(),
      ["background-master", "background-mobile", "reduced-motion"],
      poemFile
    );
    assert.ok(promptPackage.soundscape_prompts.length >= 1, poemFile);
    assert.ok(promptPackage.review_checklist.length >= 7, poemFile);
  }
});
