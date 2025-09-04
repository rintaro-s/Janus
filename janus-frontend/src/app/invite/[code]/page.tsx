"use client";

import { useUser } from "@auth0/nextjs-auth0";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ApiClient } from "../../lib/api";

export default function InvitePage() {
  const { user, isLoading: userLoading, error: userError } = useUser();
  const params = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const inviteCode = params.code as string;
  const apiClient = new ApiClient();

  const handleJoinServer = async () => {
    if (!inviteCode) {
      setError('招待コードが無効です');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const membership = await apiClient.joinServer(inviteCode);
      setSuccess(true);
      
      // 3秒後にサーバーページにリダイレクト
      setTimeout(() => {
        router.push(`/servers/${membership.server_id}`);
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'サーバーへの参加に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  if (userLoading) return <div className="p-4">Loading...</div>;
  if (userError) return <div className="p-4 text-red-500">Error: {userError.message}</div>;

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">サーバーに参加</h1>
            <p className="text-gray-600 mb-6">
              サーバーに参加するにはログインが必要です
            </p>
            <a
              href="/api/auth/login"
              className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded transition duration-200"
            >
              ログインして参加
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
          <div className="text-center">
            <div className="text-green-500 text-6xl mb-4">✓</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">参加完了！</h1>
            <p className="text-gray-600 mb-6">
              サーバーに正常に参加しました。サーバーページにリダイレクトします...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">サーバーに参加</h1>
          <p className="text-gray-600 mb-2">
            ユーザー: {user.name || user.email}
          </p>
          <p className="text-gray-600 mb-6">
            招待コード: <code className="bg-gray-100 px-2 py-1 rounded">{inviteCode}</code>
          </p>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <button
              onClick={handleJoinServer}
              disabled={loading}
              className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white font-bold py-2 px-4 rounded transition duration-200"
            >
              {loading ? 'サーバーに参加中...' : 'サーバーに参加'}
            </button>
            
            <a
              href="/servers"
              className="block w-full bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded transition duration-200 text-center"
            >
              サーバー一覧に戻る
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
