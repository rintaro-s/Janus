import { getAccessToken } from "@auth0/nextjs-auth0";

// 型定義
export interface User {
  id: number;
  auth0_id: string;
  email: string;
  name?: string;
  created_at: string;
  updated_at: string;
}

export interface Server {
  id: number;
  name: string;
  description?: string;
  owner_id: number;
  invite_code?: string;
  created_at: string;
  updated_at: string;
  // リレーション
  owner?: User;
  role?: 'owner' | 'admin' | 'member';
  members_count?: number;
}

export interface Channel {
  id: number;
  name: string;
  description?: string;
  server_id: number;
  created_at: string;
  updated_at: string;
  // リレーション
  server?: Server;
}

export interface Post {
  id: number;
  content: string;
  channel_id: number;
  user_id: number;
  created_at: string;
  updated_at: string;
  // リレーション
  channel?: Channel;
  user?: User;
}

export interface Membership {
  id: number;
  user_id: number;
  server_id: number;
  role: 'owner' | 'admin' | 'member';
  created_at: string;
  updated_at: string;
  // リレーション
  user?: User;
  server?: Server;
}

export interface Invitation {
  id: number;
  server_id: number;
  invite_code: string;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

// APIクライアント
export class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
  }

  private async getAuthHeaders(): Promise<HeadersInit> {
    try {
      const accessToken = await getAccessToken();
      return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      };
    } catch (error) {
      throw new Error('認証トークンの取得に失敗しました');
    }
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error: ${response.status} ${errorText}`);
    }
    return response.json();
  }

  // サーバー管理
  async getServers(): Promise<Server[]> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers`, { headers });
    return this.handleResponse<Server[]>(response);
  }

  async getServer(id: number): Promise<Server> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${id}`, { headers });
    return this.handleResponse<Server>(response);
  }

  async createServer(data: { name: string; description?: string }): Promise<Server> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return this.handleResponse<Server>(response);
  }

  async updateServer(id: number, data: { name?: string; description?: string }): Promise<Server> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
    return this.handleResponse<Server>(response);
  }

  async deleteServer(id: number): Promise<void> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${id}`, {
      method: 'DELETE',
      headers,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error: ${response.status} ${errorText}`);
    }
  }

  // 招待機能
  async generateInviteCode(serverId: number): Promise<Invitation> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/invitations`, {
      method: 'POST',
      headers,
    });
    return this.handleResponse<Invitation>(response);
  }

  async joinServer(inviteCode: string): Promise<Membership> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/join`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ invite_code: inviteCode }),
    });
    return this.handleResponse<Membership>(response);
  }

  // チャンネル管理
  async getChannels(serverId: number): Promise<Channel[]> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels`, { headers });
    return this.handleResponse<Channel[]>(response);
  }

  async getChannel(serverId: number, channelId: number): Promise<Channel> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels/${channelId}`, { headers });
    return this.handleResponse<Channel>(response);
  }

  async createChannel(serverId: number, data: { name: string; description?: string }): Promise<Channel> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return this.handleResponse<Channel>(response);
  }

  async updateChannel(serverId: number, channelId: number, data: { name?: string; description?: string }): Promise<Channel> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels/${channelId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
    return this.handleResponse<Channel>(response);
  }

  async deleteChannel(serverId: number, channelId: number): Promise<void> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels/${channelId}`, {
      method: 'DELETE',
      headers,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error: ${response.status} ${errorText}`);
    }
  }

  // 投稿管理
  async getPosts(serverId: number, channelId: number): Promise<Post[]> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels/${channelId}/posts`, { headers });
    return this.handleResponse<Post[]>(response);
  }

  async getPost(serverId: number, channelId: number, postId: number): Promise<Post> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels/${channelId}/posts/${postId}`, { headers });
    return this.handleResponse<Post>(response);
  }

  async createPost(serverId: number, channelId: number, data: { content: string }): Promise<Post> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels/${channelId}/posts`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return this.handleResponse<Post>(response);
  }

  async updatePost(serverId: number, channelId: number, postId: number, data: { content: string }): Promise<Post> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels/${channelId}/posts/${postId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
    return this.handleResponse<Post>(response);
  }

  async deletePost(serverId: number, channelId: number, postId: number): Promise<void> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/channels/${channelId}/posts/${postId}`, {
      method: 'DELETE',
      headers,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error: ${response.status} ${errorText}`);
    }
  }

  // メンバーシップ管理
  async getServerMembers(serverId: number): Promise<Membership[]> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/memberships`, { headers });
    return this.handleResponse<Membership[]>(response);
  }

  async updateMemberRole(serverId: number, membershipId: number, role: 'admin' | 'member'): Promise<Membership> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/memberships/${membershipId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ role }),
    });
    return this.handleResponse<Membership>(response);
  }

  async removeMember(serverId: number, membershipId: number): Promise<void> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}/api/v1/servers/${serverId}/memberships/${membershipId}`, {
      method: 'DELETE',
      headers,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error: ${response.status} ${errorText}`);
    }
  }
}

// デフォルトエクスポートと名前付きエクスポートの両方を提供
export const apiClient = new ApiClient();
export default ApiClient;
