# Janus-backend

## これは何？

このリポジトリは、Janusのバックエンド部分のリポジトリです。

## 技術スタック

- Ruby on Rails
- Auth0(認証プラットフォーム)

## 環境構築

まず、[GitHubのリポジトリ](https://github.com/Retasusan/janus-backend)をクローンします。
クローンは、以下のコマンドで行えます。

```bash
cd リポジトリを置きたいディレクトリ
git clone https://github.com/Retasusan/janus-backend.git
```

次に、クローンしたディレクトリに移動します。

```bash
cd janus-backend
```

次に、起動に必要な環境変数を設定します。`.env.local`ファイルを作成して環境変数を設定してください。環境変数は、[Retasusan](https://github.com/Retasusan)にコンタクトをとって、共有してもらってください。

最後に、サーバーを起動します。Dockerを使用するので、Docker Desktopなどをインストールしてから、以下のコマンドを実行してください。

```bash
docker compose up -d
```

Dockerのデーモンが起動していることを確認した上で、起動してください。また、ポート番号を8000に変えているので、サーバの起動はそのポートにアクセスして確認してください。

## コマンドの実行

コマンドを実行するには、以下のコマンドで、コンテナに入ります。

```bash
docker compose exec backend bash
```

## API エンドポイント

以下はバックエンドで現在提供している主な API エンドポイントの一覧です。各 API は `BASE_URL` の下で `/api/v1` の名前空間に配置されています（例: `http://localhost:8000/api/v1`）。

- GET  /up
	- ヘルスチェック。アプリ起動と DB 接続を確認して 200 を返します。
- GET  /auth/verify_token
	- トークン検証用の簡易エンドポイント（認証関連の確認に使用）。

名前空間: /api/v1
- Resource: /test
	- テスト用コントローラー（開発/デバッグ用）

- Resource: /servers
	- GET    /api/v1/servers            : サーバー一覧を取得
	- POST   /api/v1/servers            : サーバー作成
	- GET    /api/v1/servers/:id        : サーバー詳細
	- PUT/PATCH /api/v1/servers/:id     : サーバー更新
	- DELETE /api/v1/servers/:id        : サーバー削除

	ネストリソース（サーバー配下）:
	- /servers/:server_id/channels
		- GET    : チャンネル一覧
		- POST   : チャンネル作成
		- GET    /:id : チャンネル詳細
		- PUT/PATCH /:id : チャンネル更新
		- DELETE /:id : チャンネル削除

	- /servers/:server_id/channels/:channel_id/posts
		- GET    : 投稿一覧
		- POST   : 投稿作成
		- GET    /:id : 投稿詳細
		- PUT/PATCH /:id : 投稿更新
		- DELETE /:id : 投稿削除

	- /servers/:server_id/memberships
		- GET    : サーバーメンバー一覧
		- POST   : メンバー追加（招待）
		- PUT/PATCH /:id : メンバー権限変更
		- DELETE /:id : メンバー削除

認証・権限:
- 多くのエンドポイントは JWT による認証を想定しています（Auth0 を利用）。
- 認可は Membership による役割（owner/admin/member）に基づくチェックが行われます。

補足:
- Compose ではホスト側 8000 ポートにマップしています（`compose.yml` の `8000:3000`）。
- 詳細なリクエストボディやレスポンスのスキーマはコントローラや spec を参照してください（`app/controllers/api/v1`、`spec/integration`）。

