# OpenPoem

[简体中文](README.md) · [繁體中文](README.zh-Hant.md) · [English](README.en.md)

> Default language: Simplified Chinese. Documents without a language suffix are the default entry points.

OpenPoem is an open, validatable, and traceable data community for classical Chinese poetry.

The project uses the ResonA Open Poem Package (ROPP) to describe five layers of a poem:

- Sound: modern Mandarin, human performances, historical-pronunciation candidates, and soundscape metadata.
- Text: source text, Simplified and Traditional Chinese displays, variants, and glyph notes.
- Scene: the poet’s circumstances, interpretations of mood, and modern artistic scenes.
- Interpretation: annotations, literal and literary translations, imagery, and cultural concepts.
- Collation: evidence, disputes, and open research questions.

OpenPoem does not claim a single correct version. Its goal is to make the source, contributor, version, license, and known disputes of every item visible.

## Important boundaries

- Merging a Pull Request adds a package to the open candidate dataset.
- A merge does not constitute publication, recommendation, expert review, or academic endorsement by ResonA.
- This repository does not store ResonA user ratings, reputation, editorial decisions, or platform publication status.
- Audio, images, scans, and fonts require separate rights declarations. A public-domain ancient text does not make a modern edition or digital asset free to use.

## Repository structure

```text
openpoem/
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
  docs/
    spec.md
  tools/
    validate.mjs
  .github/
```

## Quick start

Requirement: Node.js 20 or later.

```bash
npm run validate
```

Validate a specific package:

```bash
node tools/validate.mjs poems/tang/dufu/denggao/poem.json
```

To add a poem:

1. Read the [contribution guide](CONTRIBUTING.en.md).
2. Copy an existing poem directory.
3. Update the stable IDs, source text, Simplified and Traditional Chinese text, sources, licenses, and contributors.
4. Run validation locally.
5. Open a Pull Request.

## Current specification

- Current ROPP Schema: `0.2.0`; the validator remains compatible with `0.1.0`
- Theme Prompt Package: `1.0.0`
- All 32 starter packages—the initial 30 plus *Song of the Great Wind* and *Man Jiang Hong*—now use ROPP `0.2.0`, with poem-line prompt packages, three image specifications, and layered soundscape prompts embedded in every poem
- Specification: [简体中文](docs/spec.md) · [繁體中文](docs/spec.zh-Hant.md) · [English](docs/spec.en.md)
- Schema: [schema/v0.2/poem-package.schema.json](schema/v0.2/poem-package.schema.json)
- Prompt template: [templates/theme-prompt-package-v1/dingfengbo.json](templates/theme-prompt-package-v1/dingfengbo.json)

The `0.x` series is experimental. Breaking changes will include migration guidance and will not silently redefine existing fields.

ROPP `0.2.0` permits AI-assisted offline generation of background-image and modern artistic soundscape candidates. Outputs must retain prompts, model details, hashes, and content credentials and pass rights, safety, and human review before platform publication. Runtime generation and automatic publication remain prohibited.

## Licensing

- Validation tools and automation code: MIT.
- Schema, specification, and original structured community contributions: CC BY 4.0 unless a file or package states otherwise.
- Ancient works, modern editions, translations, recordings, images, scans, and fonts follow their individual `rights` declarations.

See [LICENSE](LICENSE) for details.

## Community

- New poem submissions: Pull Requests.
- Corrections and source additions: Issues or Pull Requests.
- Contribution guide: [简体中文](CONTRIBUTING.md) · [繁體中文](CONTRIBUTING.zh-Hant.md) · [English](CONTRIBUTING.en.md).
- Security policy: [简体中文](SECURITY.md) · [繁體中文](SECURITY.zh-Hant.md) · [English](SECURITY.en.md).
- Code of conduct: [简体中文](CODE_OF_CONDUCT.md) · [繁體中文](CODE_OF_CONDUCT.zh-Hant.md) · [English](CODE_OF_CONDUCT.en.md).
