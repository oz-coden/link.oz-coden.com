# oz-coden Links

リンク集と短縮 URL を Cloudflare Workers Static Assets で配信します。Node.js 22 以降で `npm run build` を実行すると、テスト後に HTML、CSS、JavaScript、404 ページ、転送定義を dist/ に出力します。外部パッケージや Worker スクリプトは不要です。

## リンクの編集

links.json の links は表示順に並べます。path は先頭のスラッシュを除いた英小文字・数字・ハイフン・スラッシュのパスです。aliases は同じ転送先を使う追加パスです。shortcuts にキーと HTTPS URL の組を追加すると /r/{key} から転送されます。転送はすべて 302 です。一覧に表示しない短縮 URL も公開情報なので、秘密情報や署名付き URL は登録しないでください。

## 配信

Workers Builds で main を選び、プロジェクト名を oz-coden-link、ビルドを `npm run build`、デプロイを `npx wrangler deploy` に設定します。独自ドメインは設定に含まれていません。workers.dev で表示・転送・未知パスの 404 を確認した後に、ドメインを割り当ててください。コピーする URL はプレビューでも https://link.oz-coden.com を使用します。
