#!/usr/bin/env python3
"""
health_check.py

目的: 本番に近い動作で API を監視するシンプルなチェックスクリプト。
- /up エンドポイントを確認（アプリ起動 + DB 接続）
- 認証が必要な場合、環境変数 AUTH_TOKEN を使って /api/v1/servers へアクセス

設定: 環境変数で変更可能
- BASE_URL (例: http://localhost:8000)
- AUTH_TOKEN (任意)

戻り値: exit code 0 = OK, 非0 = 異常
"""

import os
import sys
import requests

BASE_URL = os.environ.get('BASE_URL', 'http://localhost:8000').rstrip('/')
AUTH_TOKEN = os.environ.get('AUTH_TOKEN')
TIMEOUT = 5

HEADERS = {'Accept': 'application/json'}
if AUTH_TOKEN:
    HEADERS['Authorization'] = f'Bearer {AUTH_TOKEN}'


def check_up():
    url = f"{BASE_URL}/up"
    try:
        r = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
        print(f"GET {url} -> {r.status_code}")
        print(r.text)
        return r.status_code == 200
    except Exception as e:
        print(f"/up check failed: {e}")
        return False


def check_servers():
    url = f"{BASE_URL}/api/v1/servers"
    try:
        r = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
        print(f"GET {url} -> {r.status_code}")
        try:
            print(r.json())
        except Exception:
            print(r.text)
        return r.status_code == 200
    except Exception as e:
        print(f"servers check failed: {e}")
        return False


def main():
    ok = True
    print('Checking /up...')
    if not check_up():
        ok = False

    print('\nChecking authenticated /api/v1/servers (if AUTH_TOKEN provided)')
    if AUTH_TOKEN:
        if not check_servers():
            ok = False
    else:
        print('AUTH_TOKEN not provided; skipping authenticated endpoint check')

    if ok:
        print('\nHEALTH OK')
        sys.exit(0)
    else:
        print('\nHEALTH FAIL')
        sys.exit(2)


if __name__ == '__main__':
    main()
