# oz-coden Links

リンク集と短縮 URL を Cloudflare Workers Static Assets で配信します。Node.js 22 以降で `npm run build` を実行すると、テスト後に HTML、CSS、JavaScript、404 ページ、転送定義を dist/ に出力します。外部パッケージや Worker スクリプトは不要です。

## リンクの編集

[links.json](links.json) でリンクを管理します。用途に応じて次のどちらかに追加します。

| 用途 | 編集先 | 確認する URL |
| --- | --- | --- |
| 一覧に名前と説明を載せる | `links` 配列 | `/<path>` とトップの一覧 |
| 短縮 URL だけを発行する | `shortcuts` オブジェクト | `/r/<key>` |

たとえば次の要素を既存の `links` 配列に追加します。`path` と宛先は実際のものに置き換えてください。

```json
{"path":"guide","name":"Guide","label":"ガイド","labelEn":"Guide","url":"https://example.org/guide/","color":"blue"}
```

色は `blue`、`green`、`orange`、`violet` から選びます。英語の表記には `nameEn` と `labelEn` が使えます。転送専用の例は `"guide": "https://example.org/guide/"` です。`shortcuts` の中に追加します。公開用の先頭要素 `r` は短縮 URL 用に予約しています。

`npm run build` で検査して `dist/_redirects` の該当行を確認します。単純なローカルのファイル配信では転送規則は実行されません。公開後は実際の URL に `curl -I` を実行し、`302` と `Location` を確認します。`links` を変更したときは管理者がメインサイトの検索とメニューを同期します。`shortcuts` は検索に含まれません。

`links` は表示順に並べます。`path` は先頭のスラッシュを除いた英小文字・数字・ハイフン・スラッシュのパスです。`forwardPath` を `true` にすると、末尾のスラッシュ付き URL と後続パスも転送します。完全一致を先に、続いて長い接頭辞から順にワイルドカードを生成します。shortcuts にキーと HTTPS URL の組を追加すると /r/{key} から転送されます。転送はすべて 302 です。一覧に表示しない短縮 URL も公開情報なので、秘密情報や署名付き URL は登録しないでください。

既存の短縮 URL `/twitter` は完全一致で `/x` と同じ宛先へ転送します。投稿などの後続パスには `/x/status/...` を使います。

## AtCoder テンプレート

プロフィール配下は `/atcoder/history` のような 1 階層のパスを転送します。テンプレート配下の複数階層を GitHub へ転送できるように、プロフィール側はワイルドカードを使用しません。

`/atcoder/template` はリポジトリのトップへ転送します。旧リンク `/atcoder/template/2026_10_17` だけは例外として同じトップへ転送します。個別のコミットは管理しません。

ほかの後続パスはそのままリポジトリの URL に追加します。例えば `/atcoder/template/issues` は GitHub の Issues へ移動します。ファイルやディレクトリを指定する場合は GitHub の URL と同じく `blob/<ref>/...` または `tree/<ref>/...` を使います。転送先の存在確認は行いません。

ビルド時に _redirects の静的ルール数と動的ルール数を表示します。静的 2,000 件、動的 100 件、1 行 1,000 文字のいずれかを超えるとビルドを中止します。

## 配信

Workers Builds で main を選び、プロジェクト名を oz-coden-link、ビルドを `npm run build`、デプロイを `npx wrangler deploy` に設定します。独自ドメインは設定に含まれていません。配信先で一覧・転送・未知パスの 404 を確認してください。コピーする URL はプレビューでも https://link.oz-coden.com を使用します。

## 共通デザイン

oz-coden.com の `shared/ui/` が正本です。ヘッダー、テーマ選択、見出し、一覧行、フッターと 404 は共通部品から生成します。ゲームと小ネタは [Play](https://play.oz-coden.com/errors/) で配信します。リンク集のビルドと表示は Link 単体で完結します。

```sh
npm run sync:ui -- ../oz-coden.com
npm run build
```

更新は oz-coden.com 側で行い、上のコマンドで vendor/ui と shared-ui.json をまとめて更新します。ビルド時は配布ファイルの SHA-256 を照合します。配信対象は生成済み HTML とブラウザ用ファイル、転送定義です。

## 利用条件

共通 UI を含め、このリポジトリの自作部分には再利用ライセンスを付与していません。第三者の著作物には各権利者の利用条件が適用されます。
