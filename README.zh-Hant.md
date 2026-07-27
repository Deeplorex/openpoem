# OpenPoem

[简体中文](README.md) · [繁體中文](README.zh-Hant.md) · [English](README.en.md)

> 預設語言：簡體中文。沒有語言後綴的文件是預設入口。

OpenPoem 是一個開放、可校驗、可追溯的中國古典詩詞資料社群。

本專案使用 ResonA Open Poem Package（ROPP）描述單首詩詞的：

- 聲：現代普通話、真人演繹、歷史音候選與環境聲中繼資料。
- 字：底本、簡繁展示、異文與字形說明。
- 境：作者處境、心境解釋和現代藝術化意境。
- 解：註釋、直譯、文學譯文、意象與文化概念。
- 校：證據、爭議和待補充問題。

OpenPoem 的目標不是宣告唯一正確版本，而是讓每項內容都能看到來源、貢獻者、版本、許可和已知爭議。

## 重要邊界

- Pull Request 合併表示資料包進入開放候選資料集。
- 合併不等於響古平台發佈、推薦、專家審核或學術認定。
- 本倉庫不保存響古使用者評分、聲望、編輯結論和平台發佈狀態。
- 音訊、圖片、掃描件和字型必須提供獨立授權；古代正文屬於公版不代表現代整理或數位資產也可自由使用。

## 倉庫結構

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

## 快速開始

要求：Node.js 20 或更高版本。

```bash
npm run validate
```

校驗指定資料包：

```bash
node tools/validate.mjs poems/tang/dufu/denggao/poem.json
```

新增詩詞：

1. 閱讀[貢獻指南](CONTRIBUTING.zh-Hant.md)。
2. 複製一個現有詩詞目錄。
3. 修改穩定 ID、底本、簡繁正文、來源、許可和貢獻者。
4. 在本機執行校驗。
5. 提交 Pull Request。

## 當前規範

- 目前 ROPP Schema：`0.2.0`，驗證器繼續相容 `0.1.0`
- Theme Prompt Package：`1.0.0`
- 首批 30 首及補充的《大風歌》《滿江紅》共 32 個詩詞包均已升級到 ROPP `0.2.0`，每首內嵌詩句級提示詞包、三種畫面規格和環境聲分層提示
- 規範：[简体中文](docs/spec.md) · [繁體中文](docs/spec.zh-Hant.md) · [English](docs/spec.en.md)
- Schema：[schema/v0.2/poem-package.schema.json](schema/v0.2/poem-package.schema.json)
- 提示詞樣板：[templates/theme-prompt-package-v1/dingfengbo.json](templates/theme-prompt-package-v1/dingfengbo.json)

`0.x` 為試行階段。破壞性修改會提供遷移說明，不會靜默改變既有欄位含義。

ROPP `0.2.0` 允許使用 AI 離線生成背景圖和現代藝術化環境聲候選。生成結果必須保留提示詞、模型、雜湊和內容憑據，經過權利、安全及人工審核後才能由平台發佈；執行階段生成和自動發佈仍被禁止。

## 許可

- 校驗工具和自動化程式碼：MIT。
- Schema、規範和社群結構化整理成果：CC BY 4.0，除非檔案或資料包另有聲明。
- 古代作品、現代整理、翻譯、錄音、圖片、掃描件和字型分別遵循各自的 `rights` 聲明。

詳見 [LICENSE](LICENSE)。

## 社群

- 新詩提交：Pull Request。
- 糾錯與資料補充：Issue 或 Pull Request。
- 貢獻指南：[简体中文](CONTRIBUTING.md) · [繁體中文](CONTRIBUTING.zh-Hant.md) · [English](CONTRIBUTING.en.md)。
- 安全政策：[简体中文](SECURITY.md) · [繁體中文](SECURITY.zh-Hant.md) · [English](SECURITY.en.md)。
- 行為規範：[简体中文](CODE_OF_CONDUCT.md) · [繁體中文](CODE_OF_CONDUCT.zh-Hant.md) · [English](CODE_OF_CONDUCT.en.md)。
