#!/usr/bin/env python3
"""
janus-backend/test.py

簡易APIテストスクリプト。

使い方（環境変数で設定）：
- BASE_URL     : デフォルト http://localhost:3000
- API_PREFIX   : デフォルト /api/v1
- AUTH_TOKEN   : JWT 等を設定すると Authorization: Bearer <token> を付与
- SKIP_MUTATING: '1' または 'true' にすると POST/PUT/DELETE 等の破壊的操作をスキップ（デフォルト: true）

目的: 各エンドポイントの応答確認・基本的なCRUDフローの検証を簡易に行う。
注意: 実際の破壊的操作はデフォルトでスキップされます。必要に応じて SKIP_MUTATING を外してください。
"""

import os
import sys
import time
from datetime import datetime

try:
    import requests
except Exception:
    print("requests モジュールが必要です。インストール: pip install requests")
    sys.exit(1)


BASE_URL = os.environ.get("BASE_URL", "http://localhost:8000").rstrip('/')
API_PREFIX = os.environ.get("API_PREFIX", "/api/v1").rstrip('/')
AUTH_TOKEN = os.environ.get("AUTH_TOKEN") or os.environ.get("TOKEN")
SKIP_MUTATING = os.environ.get("SKIP_MUTATING", "true").lower() in ("1", "true", "yes")

HEADERS = {"Accept": "application/json"}
if AUTH_TOKEN:
    HEADERS["Authorization"] = f"Bearer {AUTH_TOKEN}"

TIMEOUT = 5


def url(path: str) -> str:
    path = path.lstrip('/')
    return f"{BASE_URL}{API_PREFIX}/{path}"


def do_request(method, path, **kwargs):
    u = url(path)
    print(f"\n[{method}] {u}")
    print("Headers:", HEADERS)
    if 'json' in kwargs:
        print("Payload:", kwargs['json'])
    try:
        resp = requests.request(method, u, headers=HEADERS, timeout=TIMEOUT, **kwargs)
    except requests.exceptions.RequestException as e:
        print("Request failed:", e)
        return None
    print("Status:", resp.status_code)
    ct = resp.headers.get('Content-Type', '')
    if 'application/json' in ct:
        try:
            print(resp.json())
        except Exception:
            print(resp.text)
    else:
        print(resp.text[:1000])
    return resp


def main():
    print("Janus backend API quick tester")
    print("BASE_URL:", BASE_URL)
    print("API_PREFIX:", API_PREFIX)
    print("SKIP_MUTATING:", SKIP_MUTATING)

    # Basic read endpoints
    do_request('GET', 'servers')

    if SKIP_MUTATING:
        print('\nSKIP_MUTATING=True のため作成・更新・削除操作はスキップされます。')
        return

    # Mutating sequence: create server -> create channel -> create post -> create membership
    ts = datetime.utcnow().strftime('%Y%m%d%H%M%S')
    server_payload = {"name": f"test-server-{ts}", "description": "Created by test.py"}
    r = do_request('POST', 'servers', json=server_payload)
    if not r or r.status_code not in (200, 201):
        print('サーバー作成に失敗しました。レスポンスを確認してください。')
        return
    server = r.json() if r.headers.get('Content-Type','').startswith('application/json') else {}
    server_id = server.get('id') or server.get('data', {}).get('id')
    print('created server id ->', server_id)

    if not server_id:
        print('サーバーIDが取得できません。以降の操作を中止します。')
        return

    channel_payload = {"name": "general", "kind": "text", "description": "test channel"}
    r = do_request('POST', f'servers/{server_id}/channels', json=channel_payload)
    if not r or r.status_code not in (200, 201):
        print('チャンネル作成に失敗しました。')
        return
    ch = r.json()
    channel_id = ch.get('id') or ch.get('data', {}).get('id')
    print('created channel id ->', channel_id)

    if channel_id:
        post_payload = {"content": "Hello from test.py", "attachments": []}
        r = do_request('POST', f'servers/{server_id}/channels/{channel_id}/posts', json=post_payload)
        if r and r.status_code in (200, 201):
            p = r.json()
            print('created post ->', p.get('id') or p.get('data', {}).get('id'))

    # Membership creation (invite) - payload depends on API; try a common shape
    membership_payload = {"auth0_id": "test-user-123", "role": "member"}
    r = do_request('POST', f'servers/{server_id}/memberships', json=membership_payload)
    if r and r.status_code in (200, 201):
        print('membership created')


if __name__ == '__main__':
    main()
