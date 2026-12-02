# Bubble of Love ♡

ファンからの誕生日メッセージが、しゃぼん玉になって空を漂うサイトのスターターです。

## できること
- 複数の誕生日企画（イベント）をURLごとに表示
- ニックネーム／匿名で140文字まで投稿
- 投稿メッセージをしゃぼん玉として表示
- Supabase Realtimeで新しい投稿を他の閲覧者にも反映
- モバイル対応、動きの一時停止

## 1. Supabaseを準備
1. https://supabase.com/ でプロジェクトを作成
2. Dashboardの SQL Editor を開き、`supabase/schema.sql` の内容を実行
3. Project Settings > API から Project URL と publishable key（または anon key）を取得
4. プロジェクト直下に `.env` を作り、`.env.example` を参考に2つの値を設定

`.env` の例:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-key
```

公開用キー（publishable / anon）はブラウザで使う前提のキーです。**service_role / secret key は絶対に設定しないでください。**

## 2. ローカルで確認
Node.js 20以上を用意して、プロジェクトフォルダで:
```
npm install
npm run dev
```
表示されたローカルURLを開きます。

Supabase未設定の場合はサンプルの泡が表示され、投稿はできないプレビューになります。

## 3. 誕生日企画を追加
Supabase Dashboard > SQL Editorで、イベントごとに次のSQLを実行:
```
insert into public.birthday_events (slug, title, subtitle)
values ('event-slug', 'Happy Birthday, 推しの名前 ♡', 'お祝いメッセージを空いっぱいに。');
```
URLは `https://あなたのサイト/?event=event-slug` です。slugは半角英数字とハイフン推奨。最初の企画は `?event=my-favorite` です。

## 4. Vercelで公開
1. GitHubにこのフォルダを新規リポジトリとしてアップロード
2. https://vercel.com/ でGitHubリポジトリをImport
3. Environment Variablesに `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` を設定
4. Deployを実行

以後、URLをXなどで共有できます。

## 公開前に必ず確認すること
このスターターは「URLを知っている人なら誰でも投稿・閲覧できる」設定です。公開前に以下を検討してください。
- 公開投稿にはスパムや不適切な内容が混ざる可能性があります。Supabase Dashboardから削除できますが、管理画面や自動フィルタはまだありません。
- SQLのRLSは基本的な入力制限のみです。悪意ある大量投稿へのレート制限・CAPTCHA・通報機能は未実装です。大きく拡散する前に追加してください。
- 投稿者の個人情報を書かないよう案内し、イベント主催者の連絡先や削除方針を掲載してください。
- Supabaseの無料枠・利用条件は公開前に確認してください。
- イベント作成は管理者がSupabaseのSQL Editorから行います。一般訪問者が勝手にイベントを作る機能はありません。
