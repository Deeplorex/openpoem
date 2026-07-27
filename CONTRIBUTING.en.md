# Contribution Guide

[简体中文](CONTRIBUTING.md) · [繁體中文](CONTRIBUTING.zh-Hant.md) · [English](CONTRIBUTING.en.md)

> Default language: Simplified Chinese.

Thank you for contributing to OpenPoem. Contributions may add a new poem package or revise source texts, Simplified and Traditional Chinese displays, variants, pronunciation, translations, scenes, sources, or rights information.

## 1. Decide whether the contribution belongs here

Suitable contributions include:

- Poem text, source-edition information, and variants backed by reliable sources.
- Human-reviewed Simplified and Traditional Chinese displays.
- Annotations, literal translations, literary translations, and cultural concepts.
- Systems, periods, regions, evidence, and recordings for historical-pronunciation candidates.
- Properly licensed audio, images, scans, and font assets.
- Scene themes clearly labeled as modern artistic expression.
- Candidate background images and modern artistic soundscapes generated offline from a Theme Prompt Package, with complete provenance and human review.

Do not submit:

- Large copied passages without a source.
- Modern editions, translations, recordings, images, or scans without demonstrable permission.
- Claims that a historical pronunciation is “how people really spoke” or “the only correct version.”
- Platform ratings, reputation, expert endorsements, recommendation status, or publication status.
- Audio or images embedded as Base64.
- Arbitrary HTML, scripts, or executable files.

## 2. One poem per package

Directory format:

```text
poems/{dynasty}/{author}/{work}/poem.json
```

Directories and stable IDs use lowercase Latin letters, digits, and hyphens.

Example:

```text
poems/tang/dufu/denggao/poem.json
```

## 3. Required content

Every package must contain at least:

- `schema_version`
- `package_id`
- `package_version`
- `package_rights_id`
- `submission`
- `poem`
- `text`
- `rights`
- `provenance`

Every line of the poem must contain:

- Source or adopted text.
- Simplified Chinese display text.
- Traditional Chinese display text.

The two display scripts require human review. One-to-many conversions must not rely solely on automated conversion.

## 4. Sources and licensing

- Sources must include locatable bibliographic information or a reliable digital source.
- Ancient poem text may be in the public domain, but modern editions, punctuation, translations, and digitized materials require separate review.
- Use SPDX identifiers. For non-standard permissions, use a `LicenseRef-*` identifier and describe its scope.
- Model-training permission and display permission are separate and must not be inferred from one another.
- If rights cannot be confirmed, open an Issue for discussion rather than submitting the asset.

## 5. AI assistance

AI-assisted organization is allowed only when contributors:

- Declare it accurately in `declared_ai_assistance`.
- Describe which steps used AI.
- Have a human review every line of text, both Chinese scripts, sources, and translations.
- Do not use AI to fabricate source editions, quotations, page numbers, expert identities, or permissions.
- Use a Theme Prompt Package for generated background images or soundscapes, and record the provider, model, prompts, inputs, output hash, and human-review status in the asset's `ai_generation`.
- Submit only offline-generated candidate assets; runtime generation, automatic publication, and purported historically authentic soundscapes are prohibited.

## 6. Local validation

```bash
npm run validate
```

Validation covers:

- Core Schema constraints.
- Stable IDs and internal references.
- Prohibited platform fields.
- Local asset paths and SHA-256 hashes.
- Theme Prompt Package, generated-asset provenance, and internal references.

Passing technical validation does not constitute academic or copyright approval.

## 7. Pull Requests

Keep each Pull Request focused on one poem or one clearly defined type of revision whenever possible.

The PR description must state:

- Whether the contribution creates or revises content.
- The source edition and other sources used.
- Rights and permission status.
- Whether AI assistance was used.
- Known disputes and remaining gaps.

Maintainers may ask contributors to:

- Add sources.
- Replace unclear licensing.
- Split an oversized change.
- Preserve disputed material as a candidate or dissent instead of replacing an existing version.

## 8. Status after merge

A merged PR only enters the open candidate dataset. ResonA and other consumers still perform their own import preview, content review, and publication process.

## 9. Version changes

- Copy or source corrections: increment the patch version.
- New backward-compatible content: increment the minor version.
- Removal or redefinition of existing content: increment the major version.

Once published, a stable ID must not change because a file moves, a title changes, or contributors change.

## 10. Documentation languages

- Documents without a language suffix use Simplified Chinese and are the default entry points.
- Traditional Chinese uses `.zh-Hant.md`; English uses `.en.md`.
- When user-facing documentation changes, update all three language versions in the same Pull Request.
- Do not translate Schema identifiers, field names, stable IDs, commands, or file paths.
