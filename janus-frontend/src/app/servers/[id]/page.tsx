"use client";

import { useUser } from "@auth0/nextjs-auth0";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ApiClient, Server, Channel, Post, Membership } from "../../lib/api";

export default function ServerPage() {
  const { user, isLoading: userLoading, error: userError } = useUser();
  const params = useParams();
  const serverId = parseInt(params.id as string);
  const [server, setServer] = useState<Server | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [members, setMembers] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newPost, setNewPost] = useState("");
  const [createChannelForm, setCreateChannelForm] = useState({ name: "", description: "" });
  const [showCreateChannel, setShowCreateChannel] = useState(false);

  const apiClient = new ApiClient();

  useEffect(() => {
    if (user && serverId) {
      loadServerData();
    }
  }, [user, serverId]);

  const loadServerData = async () => {
    try {
      setLoading(true);
      const [serverData, channelsData, membersData] = await Promise.all([
        apiClient.getServer(serverId),
        apiClient.getChannels(serverId),
        apiClient.getServerMembers(serverId),
      ]);
      
      setServer(serverData);
      setChannels(channelsData);
      setMembers(membersData);
      
      // 最初のチャンネルを選択
      if (channelsData.length > 0) {
        setSelectedChannel(channelsData[0]);
        loadPosts(channelsData[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'サーバーデータの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const loadPosts = async (channelId: number) => {
    try {
      const postsData = await apiClient.getPosts(serverId, channelId);
      setPosts(postsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : '投稿の読み込みに失敗しました');
    }
  };

  const handleChannelSelect = (channel: Channel) => {
    setSelectedChannel(channel);
    loadPosts(channel.id);
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newChannel = await apiClient.createChannel(serverId, createChannelForm);
      setChannels([...channels, newChannel]);
      setCreateChannelForm({ name: "", description: "" });
      setShowCreateChannel(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'チャンネルの作成に失敗しました');
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChannel || !newPost.trim()) return;

    try {
      const post = await apiClient.createPost(serverId, selectedChannel.id, { content: newPost });
      setPosts([...posts, post]);
      setNewPost("");
    } catch (err) {
      setError(err instanceof Error ? err.message : '投稿の作成に失敗しました');
    }
  };

  const generateInviteCode = async () => {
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

  if (loading) return <div className="p-4">サーバーデータを読み込み中...</div>;

  if (!server) {
    return (
      <div className="p-4">
        <div className="text-red-500 mb-4">サーバーが見つかりません</div>
        <a href="/servers" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
          サーバー一覧に戻る
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* ヘッダー */}
      <div className="bg-white shadow-sm border-b p-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">{server.name}</h1>
            <p className="text-gray-600">{server.description}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={generateInviteCode}
              className="bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600"
            >
              招待リンク生成
            </button>
            <a href="/servers" className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600">
              サーバー一覧
            </a>
            <a href="/api/auth/logout" className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600">
              ログアウト
            </a>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 mx-4 mt-4 rounded">
          {error}
        </div>
      )}

      <div className="flex">
        {/* サイドバー - チャンネル一覧 */}
        <div className="w-64 bg-white shadow-md h-screen overflow-y-auto">
          <div className="p-4 border-b">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold">チャンネル</h2>
              <button
                onClick={() => setShowCreateChannel(!showCreateChannel)}
                className="bg-green-500 text-white px-2 py-1 rounded text-sm hover:bg-green-600"
              >
                +
              </button>
            </div>

            {showCreateChannel && (
              <form onSubmit={handleCreateChannel} className="mb-4 space-y-2">
                <input
                  type="text"
                  placeholder="チャンネル名"
                  value={createChannelForm.name}
                  onChange={(e) => setCreateChannelForm({ ...createChannelForm, name: e.target.value })}
                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="説明（任意）"
                  value={createChannelForm.description}
                  onChange={(e) => setCreateChannelForm({ ...createChannelForm, description: e.target.value })}
                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                />
                <button
                  type="submit"
                  className="w-full bg-blue-500 text-white py-1 rounded text-sm hover:bg-blue-600"
                >
                  作成
                </button>
              </form>
            )}

            <ul className="space-y-1">
              {channels.map((channel) => (
                <li key={channel.id}>
                  <button
                    onClick={() => handleChannelSelect(channel)}
                    className={`w-full text-left px-2 py-1 rounded text-sm ${
                      selectedChannel?.id === channel.id 
                        ? 'bg-blue-100 text-blue-700' 
                        : 'hover:bg-gray-100'
                    }`}
                  >
                    # {channel.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* メンバー一覧 */}
          <div className="p-4">
            <h3 className="font-semibold mb-2">メンバー ({members.length})</h3>
            <ul className="space-y-1">
              {members.map((member) => (
                <li key={member.id} className="text-sm">
                  <span className={`px-1 rounded text-xs ${
                    member.role === 'owner' ? 'bg-yellow-100 text-yellow-800' :
                    member.role === 'admin' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {member.role}
                  </span>
                  {' '}
                  {member.user?.name || member.user?.email}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* メインコンテンツ - 投稿一覧と投稿フォーム */}
        <div className="flex-1 flex flex-col">
          {selectedChannel ? (
            <>
              {/* チャンネルヘッダー */}
              <div className="bg-white border-b p-4">
                <h2 className="text-lg font-semibold"># {selectedChannel.name}</h2>
                {selectedChannel.description && (
                  <p className="text-gray-600 text-sm">{selectedChannel.description}</p>
                )}
              </div>

              {/* 投稿一覧 */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {posts.length === 0 ? (
                  <p className="text-gray-500 text-center">まだ投稿がありません</p>
                ) : (
                  posts.map((post) => (
                    <div key={post.id} className="bg-white p-4 rounded-lg shadow-sm">
                      <div className="flex items-center mb-2">
                        <span className="font-semibold">{post.user?.name || post.user?.email}</span>
                        <span className="text-gray-500 text-sm ml-2">
                          {new Date(post.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-gray-800">{post.content}</p>
                    </div>
                  ))
                )}
              </div>

              {/* 投稿フォーム */}
              <div className="bg-white border-t p-4">
                <form onSubmit={handleCreatePost} className="flex gap-2">
                  <input
                    type="text"
                    value={newPost}
                    onChange={(e) => setNewPost(e.target.value)}
                    placeholder={`#${selectedChannel.name} にメッセージを送信`}
                    className="flex-1 border border-gray-300 rounded px-3 py-2"
                  />
                  <button
                    type="submit"
                    className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
                  >
                    送信
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <p className="text-gray-500">チャンネルを選択してください</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
