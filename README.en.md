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

- ROPP Schema: `0.1.0`
- Specification: [简体中文](docs/spec.md) · [繁體中文](docs/spec.zh-Hant.md) · [English](docs/spec.en.md)
- Schema: [schema/v0.1/poem-package.schema.json](schema/v0.1/poem-package.schema.json)

The `0.x` series is experimental. Breaking changes will include migration guidance and will not silently redefine existing fields.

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
