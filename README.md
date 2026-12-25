# 山口哲平 ポートフォリオサイト

## 公開手順（GitHub Pages）

1. GitHubで `<あなたのユーザー名>.github.io` という名前の **Public** リポジトリを作成する
2. 「Add file」→「Upload files」で、このフォルダの中身（`index.html`、`style.css`、`script.js`、`images` フォルダ、`README.md`）をアップロードして Commit する
   - `index.html` はリポジトリの一番上の階層に置く
3. 「Settings」→「Pages」→ Source を「Deploy from a branch」、Branch を `main` / `/(root)` にして Save
4. 数分後に `https://<あなたのユーザー名>.github.io/` で公開される

`.nojekyll` は任意です（Jekyllの処理を省くための空ファイル）。

## 更新方法

文章や実績は `index.html`（日本語は `class="ja"`、英語は `class="en"` の部分を両方直す）、色やレイアウトは `style.css`（冒頭の `--accent` がアクセント色）を編集します。
