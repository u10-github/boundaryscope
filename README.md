# BoundaryScope

> **Local architecture diagnosis for AI-built web apps.**
> Detects responsibility concentration and boundary drift, then turns findings into small, behavior-preserving refactor suggestions for AI coding agents.

BoundaryScope is a **local-first architecture drift detector** for people who build apps with AI.

It helps human and AI catch codebase drift early — especially **responsibility concentration** and **dependency boundary violations** — so the codebase can be fixed before it breaks.

---

## English

### What is BoundaryScope?

BoundaryScope is a CLI tool that statically analyzes a TypeScript/React codebase and produces a structured diagnosis of architectural risks. It is designed to be used by **AI coding agents** (Codex, Cursor Agent, Claude Code, etc.) through machine-readable state files, not by humans reading long reports.

### Why was this built?

AI-assisted development produces code that _works for now_ but often ignores long-term structure. Files grow into god objects. Imports cross intended boundaries. Responsibility leaks across layers. These problems are invisible during development but become expensive later.

BoundaryScope makes architectural drift visible before it breaks the build.

### What does it detect?

| Signal                           | Description                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------- |
| **Responsibility concentration** | A single file does too many things (UI + routing + persistence + transport).                |
| **Boundary violation**           | A file imports across a forbidden dependency boundary (UI → storage, domain → browser API). |

### What does it suggest?

- UI vs non-UI separation
- Adapter/hook/use-case buffers for direct imports
- Behavior-preserving refactor steps
- What _not_ to change yet

### How does it work with AI coding agents?

```
1. Run npm run agent -- --target . --rules <rules>
2. AI reads reports/boundary-scope/agent-state.json
3. AI reads reports/boundary-scope/next-action.json
4. AI follows machine-readable instructions (refine rules, review findings, re-scan)
5. AI re-runs verification
6. AI summarizes result for the human
```

BoundaryScope produces **deterministic static facts**. It never calls an LLM, never sends code to external services, and never auto-modifies your source code.

### Distribution model

BoundaryScope is currently distributed as a **clone-and-run local tool**. It is not published as a maintained npm package.

```bash
git clone https://github.com/u10-github/boundaryscope.git
cd boundaryscope
npm install
npm run build
```

See [docs/project-bootstrap.md](docs/project-bootstrap.md) for how to introduce BoundaryScope into a target project.

### Quick start

```bash
# Scan a synthetic fixture to see BoundaryScope in action
npm run scan -- \
  --target tests/fixtures/synthetic/vibe-coded-tangled-app \
  --rules packages/rules/rules/synthetic-vibe-coded.rules.yaml
```

Output is written to `reports/boundary-scope/report.json` and `reports/boundary-scope/report.md`.

### Agent Mode

```bash
npm run agent -- \
  --target tests/fixtures/synthetic/vibe-coded-tangled-app \
  --rules packages/rules/rules/synthetic-vibe-coded.rules.yaml \
  --no-code-changes
```

Additional outputs:

- `reports/boundary-scope/agent-state.json`
- `reports/boundary-scope/next-action.json`
- `reports/boundary-scope/agent-summary.md`

### AI workflow use cases

| Use case               | Description                                                           | Doc                                                                                |
| ---------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Triage**             | Run to understand current architecture risk. No source changes.       | [docs/use-cases/01-triage.md](docs/use-cases/01-triage.md)                         |
| **Calibrate rules**    | Generate initial boundary rules, then re-run.                         | [docs/use-cases/02-calibrate-rules.md](docs/use-cases/02-calibrate-rules.md)       |
| **Change guard**       | After implementation, check whether risk worsened. No source changes. | [docs/use-cases/03-change-guard.md](docs/use-cases/03-change-guard.md)             |
| **Recursive refactor** | Pick one safe candidate, refactor, re-scan.                           | [docs/use-cases/04-recursive-refactor.md](docs/use-cases/04-recursive-refactor.md) |

### Safety policy

See [docs/safety-policy.md](docs/safety-policy.md) for the complete safety constraints.

### Limitations

- TypeScript/TSX only. No general multi-language support.
- Import-based analysis: dynamic requires and re-exports may be under-reported.
- Rule quality depends on the YAML layer definitions you provide.
- No LLM integration, no semantic analysis, no auto-refactoring in the tool itself.
- Local reports include file paths and metrics but not file contents by default.

### License

MIT. See [LICENSE](LICENSE). You may fork, modify, and use this project freely.

### Maintenance policy

BoundaryScope is published as a **forkable reference implementation**.

This repository is **not maintained as a community project**.

- Issues are disabled.
- Discussions are disabled.
- Pull requests are not actively reviewed.
- No support is provided.
- Please **fork** this repository and adapt it for your own workflow.
- Breaking changes may happen without notice.

---

## 日本語

### BoundaryScope とは

BoundaryScope は、**AI と一緒に作った Web アプリのコードベースが壊れる前に、責務の集中と境界の違反を検出する**ローカル診断ツールです。

AI コーディングエージェント（Codex, Cursor Agent, Claude Code など）が機械可読な状態ファイルを読み取り、次のアクションを判断することを主目的に設計されています。

### なぜ作ったか

AI 支援開発では「今は動くけど、このままだと壊れる」コードが生まれやすいです。ファイルが神クラス化し、意図しない依存が境界を越え、責務がレイヤをまたいで漏れ出します。これらの問題は開発中は見えにくく、後になって大きな修正コストになります。

BoundaryScope は、アーキテクチャの劣化がビルドを壊す前に、それを可視化します。

### 検出するもの

| シグナル     | 説明                                                                                 |
| ------------ | ------------------------------------------------------------------------------------ |
| **責務集中** | 1 つのファイルがやりすぎている（UI + ルーティング + 永続化 + 通信）。                |
| **境界違反** | 禁止された依存方向でインポートしている（UI → ストレージ、ドメイン → ブラウザ API）。 |

### 提案するもの

- UI と非 UI の分離
- 直接インポートに対するアダプター/フック/ユースケースバッファ
- 振る舞いを保ったリファクタリング手順
- まだ変えてはいけない箇所

### AI エージェントとの使い方

```
1. npm run agent -- --target . --rules <rules> を実行
2. AI が reports/boundary-scope/agent-state.json を読む
3. AI が reports/boundary-scope/next-action.json を読む
4. AI が機械可読な指示に従う（ルール調整、結果確認、再スキャン）
5. AI が検証コマンドを再実行
6. AI が人間向けに結果をまとめる
```

BoundaryScope は**決定的な静的ファクト**だけを生成します。LLM を呼び出さず、コードを外部に送信せず、ソースコードを自動変更しません。

### 利用モデル

BoundaryScope は **clone-and-run ローカルツール**として配布されています。メンテナンスされた npm パッケージとしては公開していません。

```bash
git clone https://github.com/u10-github/boundaryscope.git
cd boundaryscope
npm install
npm run build
```

対象プロジェクトへの導入方法は [docs/project-bootstrap.md](docs/project-bootstrap.md) を参照してください。

### クイックスタート

```bash
# 合成フィクスチャで動作確認
npm run scan -- \
  --target tests/fixtures/synthetic/vibe-coded-tangled-app \
  --rules packages/rules/rules/synthetic-vibe-coded.rules.yaml
```

レポートは `reports/boundary-scope/report.json` と `reports/boundary-scope/report.md` に出力されます。

### エージェントモード

```bash
npm run agent -- \
  --target tests/fixtures/synthetic/vibe-coded-tangled-app \
  --rules packages/rules/rules/synthetic-vibe-coded.rules.yaml \
  --no-code-changes
```

追加出力:

- `reports/boundary-scope/agent-state.json`
- `reports/boundary-scope/next-action.json`
- `reports/boundary-scope/agent-summary.md`

### AI ワークフローユースケース

| ユースケース         | 説明                                                       | 文書                                                                               |
| -------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **トリアージ**       | 現在のアーキテクチャリスクを把握する。ソース変更なし。     | [docs/use-cases/01-triage.md](docs/use-cases/01-triage.md)                         |
| **ルール調整**       | 初期境界ルールを生成し、再実行する。                       | [docs/use-cases/02-calibrate-rules.md](docs/use-cases/02-calibrate-rules.md)       |
| **変更ガード**       | 実装後にリスクが悪化していないか確認する。ソース変更なし。 | [docs/use-cases/03-change-guard.md](docs/use-cases/03-change-guard.md)             |
| **再帰的リファクタ** | 安全な候補を1つ選び、リファクタリングし、再スキャンする。  | [docs/use-cases/04-recursive-refactor.md](docs/use-cases/04-recursive-refactor.md) |

### セーフティポリシー

完全な安全制約については [docs/safety-policy.md](docs/safety-policy.md) を参照してください。

### 制限事項

- TypeScript/TSX のみ対応。マルチ言語非対応。
- インポートベースの解析: dynamic require や re-export は過小報告される可能性があります。
- ルールの品質は提供する YAML レイヤ定義に依存します。
- LLM 統合、意味解析、自動リファクタリングはツール自体には含まれません。
- ローカルレポートにはファイルパスとメトリクスを含みますが、ファイル内容はデフォルトでは含みません。

### ライセンス

MIT。詳細は [LICENSE](LICENSE) を参照。フォーク、修正、自由に利用してください。

### メンテナンスポリシー

BoundaryScope は**フォーク可能なリファレンス実装**として公開されています。

このリポジトリは**コミュニティプロジェクトとしてメンテナンスされていません**。

- Issue は無効化されています。
- Discussion は無効化されています。
- Pull Request は積極的にレビューされません。
- サポートは提供されません。
- このリポジトリを**フォーク**し、自身のワークフローに合わせて自由に変更してください。
- Breaking change は予告なく行われることがあります。
