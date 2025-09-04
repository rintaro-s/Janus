"use client";

import { useUser } from "@auth0/nextjs-auth0";
import { useEffect, useState } from "react";
import { ApiClient, Server } from "../lib/api";

export default function ServersPage() {
  const { user, isLoading: userLoading, error: userError } = useUser();
  const [servers, setServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({ name: "", description: "" });
  const [showCreateForm, setShowCreateForm] = useState(false);

  const apiClient = new ApiClient();

  useEffect(() => {
    if (user) {
      loadServers();
    }
  }, [user]);

  const loadServers = async () => {
    try {
      setLoading(true);
      const serversData = await apiClient.getServers();
      setServers(serversData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'サーバーの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateServer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newServer = await apiClient.createServer(createForm);
      setServers([...servers, newServer]);
      setCreateForm({ name: "", description: "" });
      setShowCreateForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'サーバーの作成に失敗しました');
    }
  };

  const handleDeleteServer = async (serverId: number) => {
    if (!confirm('このサーバーを削除しますか？')) return;
    
    try {
      await apiClient.deleteServer(serverId);
      setServers(servers.filter(s => s.id !== serverId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'サーバーの削除に失敗しました');
    }
  };

  const generateInviteCode = async (serverId: number) => {
    try {
      const invitation = await apiClient.generateInviteCode(serverId);
      const inviteUrl = `${window.location.origin}/invite/${invitation.invite_code}`;
      
      navigator.clipboard.writeText(inviteUrl);
      alert(`招待URLをクリップボードにコピーしました:\n${inviteUrl}\n\n招待コード: ${invitation.invite_code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '招待コードの生成に失敗しました');
    }
  };

  if (userLoading) return <div className="p-4">Loading...</div>;
  if (userError) return <div className="p-4 text-red-500">Error: {userError.message}</div>;
  
  if (!user) {
    return (
      <div className="p-4">
        <p className="mb-4">ログインが必要です。</p>
        <a href="/api/auth/login" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
          ログイン
        </a>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">サーバー一覧</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
          >
            {showCreateForm ? 'キャンセル' : '新しいサーバーを作成'}
          </button>
          <a href="/api/auth/logout" className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600">
            ログアウト
          </a>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {showCreateForm && (
        <div className="bg-gray-100 p-4 rounded mb-6">
          <h2 className="text-lg font-semibold mb-3">新しいサーバーを作成</h2>
          <form onSubmit={handleCreateServer} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">サーバー名</label>
              <input
                type="text"
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">説明</label>
              <textarea
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                rows={3}
              />
            </div>
            <button
              type="submit"
              className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
            >
              サーバーを作成
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <div>サーバーを読み込み中...</div>
      ) : (
        <div className="grid gap-4">
          {servers.length === 0 ? (
            <p className="text-gray-500">サーバーがありません。新しいサーバーを作成してください。</p>
          ) : (
            servers.map((server) => (
              <div key={server.id} className="border border-gray-300 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-lg font-semibold">{server.name}</h3>
                    {server.description && (
                      <p className="text-gray-600">{server.description}</p>
                    )}
                    <p className="text-sm text-gray-500">
                      作成者: {server.owner?.name || server.owner?.email} | 作成日: {new Date(server.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => generateInviteCode(server.id)}
                      className="bg-purple-500 text-white px-3 py-1 rounded text-sm hover:bg-purple-600"
                    >
                      招待リンク生成
                    </button>
                    <a
                      href={`/servers/${server.id}`}
                      className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
                    >
                      開く
                    </a>
                    {server.role === 'owner' && (
                      <button
                        onClick={() => handleDeleteServer(server.id)}
                        className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600"
                      >
                        削除
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-sm text-gray-500">
                  ロール: {server.role} | メンバー数: {server.members_count || 0}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
