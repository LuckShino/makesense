# MAKE SENSE V19

12月29日に稼働中のCloudflare Pages版V18を基準に統合した版。旧版のランタイム文字列置換・`document.write()` を廃止し、ゲーム内容・素材・操作・保存キーを維持。

## 起動

リポジトリのルートで `python -m http.server 8000` を起動し、`http://localhost:8000/pixel-v19/` を開く。ビルド不要。Cloudflare Pagesに公開する場合は、このディレクトリの中身をルートとしてデプロイする。

## ファイル構成

- `index.html` : ゲームの開始点
- `game.js` : V18を統合したゲーム本体
- `data/story.js`, `data/questions.js`, `data/words.js` : 物語、固定問題、単語データ
- `data/categories.js` : カテゴリ上の所属・除外・同音異義語・施設出題の可否（`battleUnsafe`）。カテゴリ所属と出題可否は別管理。初回に意図して作成した固定戦はそのまま。
- `data/boss-words.js` : 旧版と同一の異論戦辞書
- `data/art.js`, `assets/` : V18の画像24個。デコード後の実体は元画像と同一。
- `audio.js`, `audio/` : V18の音量・フェード・効果音・保存処理とWAV 11個。音自体は変更なし。
- `styles/` : 元のCSSの順序を保ちながら分離。

## セーブ互換性

本編のキー `makesense-rpg-pixel-v12`、音声設定 `makesense-audio-v1` を変更しない。同一オリジンで置き換えると既存セーブを引き継げる。以前の取得元情報のないセーブは、過去の対戦ログ・固定問題などの証拠から依頼対象語を復元する。古いランダム戦の未選択肢など、証拠のない取得元は推測しない。異なるオリジン（GitHub PagesとCloudflare Pagesなど）ではブラウザの保存領域が別なので、テストURLのセーブは本番には自動移行しない。

## 回帰テスト

Python版 Playwright が利用できる環境で `python tests/makesense-v19.py` を実行。PlaywrightのChromiumを利用し、任意の実行ファイルは `MAKESENSE_CHROMIUM` 環境変数で指定する。テストはローカルHTTPのみ、公開サイトや実際のプレイヤーの保存データを操作しない。

※ 本版で新しいゲームモード、ルール、施設、絵・音楽は追加していない。
