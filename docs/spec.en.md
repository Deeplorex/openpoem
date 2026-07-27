# ResonA Open Poem Package and Import Standard

[简体中文](spec.md) · [繁體中文](spec.zh-Hant.md) · [English](spec.en.md)

> Default language: Simplified Chinese. All three language versions must preserve the same field semantics; the machine-readable Schema is authoritative for structural validation.

Version: v0.2
Date: 2026-07-27
English name: ResonA Open Poem Package (ROPP)

## 1. Purpose

The ResonA Open Poem Package describes the publicly exchangeable Sound, Text, Scene, Interpretation, and Collation layers of a poem. It lets community, web, and institutional submissions enter the same validation and review pipeline.

This standard answers four questions:

1. What structure contributors use to submit a poem and related assets.
2. How the platform automatically checks formats, references, rights, and versions.
3. How operations staff preview changes, resolve conflicts, and review publication.
4. How older packages remain importable and traceable after a Schema upgrade.

A package is an exchange format, not a mirror of the platform database. Merging it into the open repository means it can be imported and reviewed further. It does not make the content an official version, recommended version, or academic conclusion.

## 2. Design principles

### 2.1 One poem per package

Each package describes one poem. Poem cycles, tune-pattern series, and thematic collections use multiple poem packages plus a separate collection manifest; they do not place multiple works in one `poem.json`.

### 2.2 JSON stores structure; files store assets

`poem.json` stores text, metadata, evidence, rights, and asset references. Binary audio, images, and scans are stored separately. Large files must not be embedded in JSON as Base64.

### 2.3 Source text and display text are separate

The source text establishes the version. Simplified and Traditional Chinese are human-reviewed display layers. Actual witness differences are recorded as variants, while visual calligraphic styles are recorded as themes or font assets. These layers must not overwrite one another.

### 2.4 Contribution and editorial review are separate

Contributors may submit sources, personal judgments, known disputes, and candidate audio, but packages must not claim platform ratings, expert identity, recommendation status, or publication status.

### 2.5 Automated validation and human review are separate

JSON Schema validates structure. The importer validates cross-field consistency, files, security, and duplication. Operations and editorial reviewers judge content, evidence, copyright, and the nature of an expression.

### 2.6 Sources and rights come first

Every publishable item must trace to contributors, sources, and licenses. Use short identifiers from the [SPDX License List](https://spdx.org/licenses/). For separate permissions that do not fit SPDX, use a `LicenseRef-` prefix and include the scope of permission.

## 3. Specification files

This repository provides:

```text
schema/
  v0.1/
    poem-package.schema.json
  v0.2/
    poem-package.schema.json
templates/
  theme-prompt-package-v1/
    dingfengbo.json
poems/
  tang/
    dufu/
      denggao/
        poem.json
tools/
  validate.mjs
```

The JSON Schema uses [Draft 2020-12](https://json-schema.org/draft/2020-12). The current Schema version is `0.2.0`; the validator remains compatible with `0.1.0`, and every package must declare its `schema_version`.

## 4. Package directory

Standard layout:

```text
poems/
  tang/
    dufu/
      denggao/
        poem.json
        README.md
        assets/
          audio/
            recitation-a.flac
          images/
            witness-page.jpg
```

Rules:

- `poem.json` must be at the package root.
- Directory names and `package_id` use lowercase Latin letters, digits, and hyphens.
- Asset paths are relative to the package root and always use `/`.
- Asset paths must not be absolute, contain `..`, or point outside the repository.
- Large audio and image files in Git should use Git LFS or release assets. The platform still copies them into controlled object storage during import.
- External URLs may be sources only. The importer must not automatically download and publish their content as platform assets.

## 5. Top-level structure

The top-level structure of `poem.json` is:

| Field | Required | Description |
|---|---:|---|
| `schema_version` | Yes | Schema version used by the package |
| `package_id` | Yes | Stable package ID |
| `package_version` | Yes | Semantic package version |
| `package_rights_id` | Yes | License for the package’s structured contribution |
| `submission` | Yes | Submission kind, summary, and target poem |
| `poem` | Yes | Work identity |
| `text` | Yes | Source text, Simplified and Traditional Chinese text, and variants |
| `sound` | No | Modern Mandarin, historical-pronunciation candidates, and soundscapes |
| `scene` | No | Poet context, scene interpretation, and themes |
| `interpretation` | No | Annotations, translations, cultural concepts, and present-day relevance |
| `collation` | No | Evidence statements, known disputes, and open research issues |
| `assets` | No | Binary asset manifest |
| `rights` | Yes | Licenses and permissions referenced by the package |
| `provenance` | Yes | Contributors, timestamps, and sources |
| `extensions` | No | Extension fields not yet in the core specification |

### 5.1 Stable IDs

A stable ID must:

- Be unique within its package.
- Remain unchanged after publication even if titles, author names, or file paths change.
- Use lowercase Latin letters, digits, and hyphens.
- Never use database sequence IDs, usernames, email addresses, or GitHub handles as asset IDs.

Recommended formats:

```text
poem: tang-dufu-denggao
line: l01
variant: var-l01-01
audio: audio-modern-user-a-v1
theme: theme-autumn-river-v1
translation: trans-en-literal-v1
```

### 5.2 Versions

- `schema_version`: maintained by ResonA.
- `package_version`: maintained by contributors using `major.minor.patch`.
- Corrections increment the patch version; new backward-compatible fields or assets increment the minor version; removal or redefinition increments the major version.
- Import records store the Schema version, package version, Git commit hash, and file SHA-256.

## 6. Five data layers

### 6.1 Text: `text`

Required content:

- A description of the source or adopted text.
- Text split into stable line IDs.
- Human-reviewed Simplified and Traditional Chinese display text.
- The responsible reviewers and review status for the two scripts.

Optional content:

- Witness information.
- Textual, glyph, phonetic-loan, punctuation, and segmentation variants.
- Notes on one-to-many Simplified/Traditional conversions.

Restrictions:

- `zh_hans` and `zh_hant` do not automatically constitute two witnesses.
- Actual witness differences must be recorded in `variants`.
- Font substitution must not alter character content.
- The label “original source appearance” may be used only with a real facsimile or scan and sufficient permission; otherwise use “source text.”

### 6.2 Sound: `sound`

May include:

- `modern_mandarin`: a baseline modern-Mandarin AI reading or a human performance.
- `historical_references`: references to a specific reconstruction system or community candidates.
- `soundscapes`: modern artistic soundscapes.

A historical-pronunciation entry must include:

- Nature of the version.
- Assumed period and region.
- Transcription or reconstruction system.
- References.
- Contributor identity type.
- Known disputes and confidence.

Packages must not contain platform ratings, recommendation status, or claims of a “single correct pronunciation.” Audio assets require a SHA-256 hash, media type, license, and the contributor’s consent scope.

### 6.3 Scene: `scene`

May include:

- Time, place, life stage, and related events.
- Weather and season, geography and space, historical atmosphere, mood, and spirit tags.
- Mood interpretation, sources, and certainty.
- Official or community candidate theme parameters.
- Recommended script, motion level, and accessibility notes.

Every visual and soundscape must be labeled as a “modern artistic scene design.” It must not claim to reconstruct a historical scene or provide the poem’s only interpretation.

#### 6.3.1 Theme Prompt Package v1

ROPP `0.2.0` adds `scene.themes[].prompt_package`. Its fixed `prompt_package_version` is `1.0.0`, and it records:

- Creative intent, visual anchors, exclusions, and poem line references.
- Semantic segments and their timing, scene state, and image or sound cues.
- Image prompts for master, mobile, and reduced-motion outputs.
- Soundscape prompts for ambience layers, excluding speech and historical-pronunciation simulation.
- Output asset references, generation policy, content credentials, and a human-review checklist.

Every image and soundscape prompt must declare `source_segment_ids`, `source_line_ids`, at least two `content_anchors`, and a `grounding_note`. Each anchor must be supported by the poem text, line commentary, key imagery, or documented author context, and must appear in both the production prompt and its grounding explanation. Invalid references, unsupported anchors, underspecified briefs, and generic templates that only substitute a title, author, or theme fail validation.

Prompt packages are production specifications, not publishable assets by themselves. They may be used offline to generate candidate background images and modern artistic soundscapes. Generated outputs must be declared in `assets`, retain provider/model/prompt/input/hash provenance in `ai_generation`, pass human review, and enter the ordinary rights and publication workflow. Runtime generation and automatic publication are prohibited.

The reference template is [`templates/theme-prompt-package-v1/dingfengbo.json`](../templates/theme-prompt-package-v1/dingfengbo.json).

### 6.4 Interpretation: `interpretation`

May include:

- A default short reading and line-by-line interpretation.
- Annotations, allusions, and key imagery.
- Literal and literary translations.
- Explanations of cultural concepts.
- Why the poem still matters today.

Literal and literary translations must remain separate and independently record language, translator, version, source, and license.

### 6.5 Collation: `collation`

Open packages submit research material, not platform conclusions:

- `evidence`: sources supporting a text, pronunciation, translation, or interpretation.
- `known_disputes`: known disputes and differing positions.
- `issues`: questions requiring further community contribution or platform review.

User ratings, reputation weights, editorial opinions, expert attributions, recommendation status, and publication status generated by the platform stay inside the platform and cannot be written directly by a package.

## 7. Assets and rights

### 7.1 Asset manifest

Every local asset contains at least:

- `asset_id`
- `kind`
- `path`
- `media_type`
- `sha256`
- `rights_id`

The importer also checks:

- The file exists.
- File size is within platform limits.
- The actual hash matches the declaration.
- Media type matches the extension and file contents.
- Audio is decodable and has a reasonable duration.
- Images contain no malicious payload or excessive pixel dimensions.
- AI-generated images and soundscapes retain prompt-package, provider, model, input, output-hash, content-credential, and human-review metadata.

### 7.2 Licensing

`rights` uses SPDX license expressions or `LicenseRef-*`:

```json
{
  "rights_id": "rights-package",
  "license_expression": "CC-BY-4.0",
  "copyright_holder": "Contributor name",
  "attribution": "Author and package link",
  "permission_note": "The platform may display, transcode, and cache this content"
}
```

Notes:

- Ancient poem text may be in the public domain, but that does not place modern editions, punctuation, translations, recordings, scans, or fonts in the public domain.
- `NOASSERTION` or a missing license can only enter a queue for completion; the content cannot be published.
- Model-training permission must be stated separately and cannot be inferred from display permission.

## 8. Community contribution

### 8.1 GitHub submission flow

```text
Fork / create a branch
  -> Copy a package template
  -> Complete poem.json and required assets
  -> Run local Schema validation
  -> Open a Pull Request
  -> CI checks structure, references, hashes, licenses, and duplicates
  -> Maintainers perform an initial content and rights review
  -> Revise or add material
  -> Merge into the candidate dataset
  -> Platform generates an import preview
  -> Operations review
  -> Enter candidate, research-review, or published status
```

The Pull Request template requires contributors to confirm at least:

- Content sources and responsibility for organization.
- Whether generative AI assisted the work.
- That they hold the rights required to submit audio, images, translations, and fonts.
- That they consent to a public contribution record.
- That a merge does not constitute platform recommendation or academic endorsement.

### 8.2 Web contributions

GitHub is not the only entry point. A future web form should produce packages in the same format and send them through the same validation and review pipeline, avoiding a second data structure.

### 8.3 Institutional batch contributions

Schools, libraries, publishers, and research teams may submit multiple independent poem packages at once. A batch manifest only lists packages and hashes; every poem is still reviewed and published independently.

## 9. Automated validation

Automated validation has four layers:

| Layer | Checks | Failure result |
|---|---|---|
| JSON syntax | UTF-8, valid JSON, no duplicate keys | Block merge and import |
| Schema | Required fields, types, enums, IDs, and path formats | Block merge and import |
| Cross-field | Unique IDs, valid references, aligned lines, rights references, equal Simplified/Traditional line counts | Block import |
| Assets and security | File existence, hashes, media type, size, and malicious content | Block asset from entering the platform |

Automated validation cannot decide:

- Whether the chosen source edition is appropriate.
- Whether historical-pronunciation evidence is credible.
- Whether a mood interpretation is sufficient.
- Whether a translation is accurate and effective.
- Whether a copyright declaration is truthful.

These questions require human review or collation.

## 10. Import process

### 10.1 Import states

```text
received
  -> schema_validated
  -> import_preview_ready
  -> needs_review
  -> approved
  -> imported_as_draft
  -> published

Any step may enter:
  rejected / needs_revision / quarantined
```

Only the platform’s internal publication flow can create `published`; a package must not declare it.

### 10.2 Import preview

Before writing to the platform, generate a preview containing:

- Counts of new, changed, and unchanged objects.
- Line-by-line differences between source text and the online version.
- New or changed Simplified/Traditional text and variants.
- New audio tracks, themes, translations, evidence, and rights.
- Unrecognized fields and extensions.
- Possible duplicate poems or assets.
- Rights, hash, and source risks.

Operations staff may accept, reject, or request revisions item by item. A single “overwrite all” operation must not replace online data.

### 10.3 Write strategy

- Package objects first enter a draft or candidate area and never write directly to published objects.
- Use stable IDs and `package_version` to determine whether an object is new or updated.
- Updates use upsert but must not overwrite ratings, editorial opinions, publication status, or platform operations records.
- Re-importing the same commit hash must return the existing import record without creating duplicate objects.
- An import completes in one transaction or equivalent atomic operation; failure of a required object rolls back the entire import.
- Binary assets are quarantined and scanned before being copied to platform object storage.
- Preserve the original package snapshot, Schema version, commit hash, importer, timestamps, and transformation log.

### 10.4 Conflict handling

The following require manual conflict resolution:

- Incompatible changes under the same stable ID.
- A contribution attempts to change the online source text.
- The same asset ID refers to a different hash.
- Simplified/Traditional text conflicts with the source text or existing variants.
- License scope narrows or the rights holder changes.
- A Schema migration may lose fields.

Conflict resolutions must record why an option was accepted and must never overwrite silently.

### 10.5 Rollback

Import records must support:

- Withdrawing drafts or candidates introduced by one import.
- Restoring modified objects to their pre-import versions.
- Preserving ratings, reviews, and objections created by other contributions.
- Retaining audit records and reference placeholders when a public asset is taken down.

## 11. Security boundaries

The importer must reject:

- Asset paths containing `..`, absolute paths, drive letters, or escaping symbolic links.
- Executable files not listed in the manifest.
- Embedded scripts, HTML event handlers, or unsanitized rich text.
- Automatic download and publication of external URL content.
- Fields claiming platform roles, ratings, expert identity, recommendation status, or publication status.
- Packages exceeding platform limits on depth, field count, array length, text length, or asset size.

The first rich-text version accepts only plain text and restricted Markdown, not arbitrary HTML.

## 12. Schema evolution

- The `0.x` series is experimental and may change after migration guidance is published.
- The platform supports imports from at least the current and previous minor versions.
- Adding optional fields increments the minor version.
- Removing fields, changing semantics, or tightening required constraints increments the major version.
- Every change includes release notes, a migration script, or explicit manual migration instructions.
- Unknown `extensions` may be preserved but are not publicly displayed.
- The internal database evolves independently; community packages must not expose every internal field.

## 13. MVP scope

### 13.1 Required in v0.1

- Publish the JSON Schema, example packages, and contribution guide.
- Support text, Simplified and Traditional Chinese displays, variants, basic interpretation, themes, audio metadata, evidence, sources, and licenses.
- Have CI validate JSON, Schema, references, paths, hashes, and basic licensing.
- Give operations staff import previews, item-level accept/reject controls, draft writes, and import logs.
- Validate at least three example packages:
  - Text-only package with both Chinese scripts.
  - Learning package with translations and a theme.
  - Sound package with a community historical-pronunciation candidate and evidence.

### 13.2 Not included in v0.1

- Automatic publication after a Git merge.
- Importing platform accounts, ratings, or reputation into public packages.
- Automatic academic correctness judgments.
- Automatic retrieval of external audio, images, or scans.
- Full TEI import/export.
- Arbitrary HTML, scripts, or plugin extensions.

### 13.3 v0.2 additions

- Add Theme Prompt Package `1.0.0` to `scene.themes[]`.
- Add semantic-segment, poem-line, content-anchor, and grounding evidence to every image and soundscape prompt across all 32 starter packages.
- Upgrade all 32 starter packages—the initial 30 plus *Song of the Great Wind* and *Man Jiang Hong*—to `0.2.0`, with a complete prompt package embedded in each theme.
- Allow offline AI generation of candidate background images and modern artistic soundscapes.
- Require provenance, rights, content credentials where available, human review, and explicit asset references for generated outputs.
- Keep runtime generation, automatic publication, and historical-pronunciation generation prohibited.

## 14. Acceptance criteria

- Every example package passes its Schema version.
- Removing any required field blocks the package.
- Invalid paths, incorrect hashes, missing rights references, and duplicate IDs are blocked.
- Re-importing the same package creates no duplicate data.
- An update package does not overwrite platform ratings, editorial opinions, or publication status.
- Operations staff can review item-level differences and risks before writing.
- A failed import leaves no partially completed objects.
- Every imported item traces to a package version, Git commit, contributors, sources, and license.
- Community contributors can create a valid package without knowing the platform database.

## 15. Reference standards

- [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12): data structures and automated validation.
- [SPDX License List](https://spdx.org/licenses/): standard short license identifiers.
- [TEI Critical Apparatus](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/TC.html): long-term compatibility reference for source text, variants, and witness relationships.
- [Unicode Ideographic Variation Database / UTS #37](https://www.unicode.org/reports/tr37/): long-term compatibility reference for registered Han ideographic variants.
