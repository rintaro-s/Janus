
---

## ディレクトリ概要（主要）
- janus-backend
  - `app/controllers/` — API コントローラ、認証関連コントローラ
  - `config/` — 環境・Auth0 設定（`auth0.yml` 等）
  - `docker` / `compose.yml` — (compose ファイルはルートに) バックエンド用
  - 起動と健康確認: `GET /up`（HealthController）
- janus-frontend
  - `src/app/` — Next.js app router のページ・API
  - auth0.js — Auth0 のサーバ側ラッパ（middleware / handler）
  - minimal-session-store.js — 開発用簡易セッションストア
  - route.ts ／ route.ts — auth エンドポイントの委譲
  - `src/app/components/` — UI コンポーネント（例: TestList.tsx）
  - `next.config.ts`, `package.json`, `.env.local`（環境変数）

---

## 必要環境変数（.env.local）
開発に最低限必要な変数（`.env.local` に設定）：
- `AUTH0_ISSUER_BASE_URL` (例: https://your-tenant.auth0.com)
- `AUTH0_BASE_URL` / `NEXT_PUBLIC_BASE_URL` (例: http://localhost:3000)
- `AUTH0_CLIENT_ID`
- `AUTH0_CLIENT_SECRET`
- `AUTH0_SECRET` (セッション暗号化用)
- `AUTH0_AUDIENCE` (API audience; 任意だが推奨)
- `AUTH0_SCOPE` (例: openid profile email)
- `NEXT_PUBLIC_API_BASE_URL` (バックエンド URL、例: http://localhost:8000)

注意: 秘密情報（Client Secret, AUTH0_SECRET 等）は公開しないでください。

---

## 起動手順（ローカル開発）

1. バックエンド（Docker Compose 推奨）
   - Docker がある場合:
     ```powershell
     cd C:\Users\s-rin\Documents\GitHub\janus\janus-backend
     docker compose up --build
     ```
     - バックエンドは通常ホストのポート `8000` 等にマッピングされています（リポジトリの env/compose を確認）。
   - ローカル Ruby 環境で:
     ```powershell
     cd janus-backend
     bundle install
     bin/rails db:migrate
     bin/rails server -p 3000
     ```
   - 健康確認:
     ```powershell
     curl http://localhost:8000/up
     ```

2. フロントエンド（Next.js 開発サーバ）
   ```powershell
   cd C:\Users\s-rin\Documents\GitHub\janus\janus-frontend
   npm install
   npm run dev
   ```
   - 開発サーバは `http://localhost:3000`（`NEXT_PUBLIC_BASE_URL` と一致させる）
   - ビルドや TypeScript チェック:
     ```powershell
     npx tsc --noEmit
     ```

---

## 認証（Auth0）概要とフロー
- フロントエンドがログインを開始: `/api/auth/login`（Next の App Route によるラップ）  
- Auth0 にリダイレクト → コールバック `/api/auth/callback` → SDK によりセッションを作成
- フロントはアクセストークン取得を `/api/auth/access_token` 経由で行う（ブラウザ互換性のため）
- 取得した Bearer トークンで Rails API を呼ぶ（`Authorization: Bearer <token>`）

実装上のポイント（開発中の注意）
- auth0.js が AuthClient を初期化し `routes`（login/callback/profile 等）を定義しています。
- 開発用の簡易セッションストアが minimal-session-store.js にあります（dev 限定。安全性は低い）。
- Auth0 管理画面で設定する Callback URL（Redirect URI）は `NEXT_PUBLIC_BASE_URL + /api/auth/callback` と必ず一致させてください。
