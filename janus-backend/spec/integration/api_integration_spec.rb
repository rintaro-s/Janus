require 'rails_helper'

RSpec.describe "API Integration Tests", type: :request do
  # Mock JWT payload for testing
  let(:mock_user_id) { "auth0|test_user_123" }
  let(:mock_jwt_payload) do
    {
      'sub' => mock_user_id,
      'aud' => 'https://api.janus.example.com',
      'iss' => 'https://dev-test.us.auth0.com/',
      'exp' => (Time.current + 1.hour).to_i,
      'iat' => Time.current.to_i
    }
  end

  before do
    # Mock authentication for tests using correct RSpec syntax
    Api::V1::ServersController.any_instance.stub(:authorize_request).and_return(true)
    Api::V1::ServersController.any_instance.stub(:current_user_id).and_return(mock_user_id)
    
    Api::V1::ChannelsController.any_instance.stub(:authorize_request).and_return(true)
    Api::V1::ChannelsController.any_instance.stub(:current_user_id).and_return(mock_user_id)
    
    Api::V1::PostsController.any_instance.stub(:authorize_request).and_return(true)
    Api::V1::PostsController.any_instance.stub(:current_user_id).and_return(mock_user_id)
    
    Api::V1::MembershipsController.any_instance.stub(:authorize_request).and_return(true)
    Api::V1::MembershipsController.any_instance.stub(:current_user_id).and_return(mock_user_id)
  end

  def auth_headers
    { 'Authorization' => 'Bearer mock_jwt_token' }
  end

  describe "Server Management Flow" do
    it "creates server, adds channels and posts with proper authorization" do
      # 1. Create a server
      post '/api/v1/servers', 
        params: { server: { name: "Test School", description: "Test server for integration" } }.to_json,
        headers: auth_headers.merge('Content-Type' => 'application/json')
      
      expect(response).to have_http_status(:created)
      server_data = JSON.parse(response.body)['server'] # Note: using 'server' not 'data'
      expect(server_data['name']).to eq("Test School")
      expect(server_data['owner_id']).to eq(mock_user_id)
      
      server_id = server_data['id']

      # 2. List servers (should include the created one)
      get '/api/v1/servers', headers: auth_headers
      
      expect(response).to have_http_status(:ok)
      servers = JSON.parse(response.body)['servers'] # Note: using 'servers' not 'data'
      expect(servers.length).to eq(1)
      expect(servers.first['id']).to eq(server_id)

      # 3. Create a channel in the server
      post "/api/v1/servers/#{server_id}/channels",
        params: { channel: { name: "General", description: "General discussion" } }.to_json,
        headers: auth_headers.merge('Content-Type' => 'application/json')
      
      expect(response).to have_http_status(:created)
      channel_data = JSON.parse(response.body)['channel'] # Note: using 'channel' not 'data'
      expect(channel_data['name']).to eq("General")
      
      channel_id = channel_data['id']

      # 4. List channels (should include the created one)
      get "/api/v1/servers/#{server_id}/channels", headers: auth_headers
      
      expect(response).to have_http_status(:ok)
      channels = JSON.parse(response.body)['channels'] # Note: using 'channels' not 'data'
      expect(channels.length).to eq(1)
      expect(channels.first['id']).to eq(channel_id)

      # 5. Create a post in the channel
      post "/api/v1/servers/#{server_id}/channels/#{channel_id}/posts",
        params: { post: { content: "Welcome to our test server!" } }.to_json,
        headers: auth_headers.merge('Content-Type' => 'application/json')
      
      expect(response).to have_http_status(:created)
      post_data = JSON.parse(response.body)['post'] # Note: using 'post' not 'data'
      expect(post_data['content']).to eq("Welcome to our test server!")
      expect(post_data['author_id']).to eq(mock_user_id)

      # 6. List posts (should include the created one)
      get "/api/v1/servers/#{server_id}/channels/#{channel_id}/posts", headers: auth_headers
      
      expect(response).to have_http_status(:ok)
      posts = JSON.parse(response.body)['posts'] # Note: using 'posts' not 'data'
      expect(posts.length).to eq(1)
      expect(posts.first['content']).to eq("Welcome to our test server!")
    end
  end

  describe "Membership Management Flow" do
    let!(:server) { Server.create!(name: "Test Server", description: "Test", owner_id: mock_user_id) }
    let!(:owner_membership) { Membership.create!(server: server, user_id: mock_user_id, role: 'owner') }

    it "manages server memberships with role-based access control" do
      # 1. List initial memberships (should have owner)
      get "/api/v1/servers/#{server.id}/memberships", headers: auth_headers
      
      expect(response).to have_http_status(:ok)
      response_body = JSON.parse(response.body)
      memberships = response_body['data'] || response_body['memberships']
      expect(memberships.length).to eq(1)
      expect(memberships.first['role']).to eq('owner')

      # 2. Add a new member
      new_user_id = "auth0|new_user_456"
      post "/api/v1/servers/#{server.id}/memberships",
        params: { membership: { user_id: new_user_id, role: 'member' } }.to_json,
        headers: auth_headers.merge('Content-Type' => 'application/json')
      
      puts "Add member response status: #{response.status}"
      puts "Add member response body: #{response.body}"
      
      expect(response).to have_http_status(:created)
      response_body = JSON.parse(response.body)
      membership_data = response_body['data'] || response_body['membership']
      expect(membership_data['user_id']).to eq(new_user_id)
      expect(membership_data['role']).to eq('member')

      # 3. Update member to admin
      membership_id = membership_data['id']
      patch "/api/v1/servers/#{server.id}/memberships/#{membership_id}",
        params: { membership: { role: 'admin' } }.to_json,
        headers: auth_headers.merge('Content-Type' => 'application/json')
      
      expect(response).to have_http_status(:ok)
      response_body = JSON.parse(response.body)
      updated_data = response_body['data'] || response_body['membership']
      expect(updated_data['role']).to eq('admin')

      # 4. List memberships again (should have 2)
      get "/api/v1/servers/#{server.id}/memberships", headers: auth_headers
      
      expect(response).to have_http_status(:ok)
      response_body = JSON.parse(response.body)
      memberships = response_body['data'] || response_body['memberships']
      expect(memberships.length).to eq(2)
      roles = memberships.map { |m| m['role'] }
      expect(roles).to contain_exactly('owner', 'admin')
    end
  end

  describe "Authorization Scenarios" do
    let!(:owner) { mock_user_id }
    let!(:member_user_id) { "auth0|member_user_789" }
    let!(:server) { Server.create!(name: "Private Server", description: "Test", owner_id: owner) }
    let!(:owner_membership) { Membership.create!(server: server, user_id: owner, role: 'owner') }
    let!(:member_membership) { Membership.create!(server: server, user_id: member_user_id, role: 'member') }

    it "enforces proper access control for server operations" do
      # Owner can update server
      patch "/api/v1/servers/#{server.id}",
        params: { server: { name: "Updated Server Name" } }.to_json,
        headers: auth_headers.merge('Content-Type' => 'application/json')
      
      expect(response).to have_http_status(:ok)

      # Reset mocking to simulate member user access
      Api::V1::ServersController.any_instance.unstub(:current_user_id)
      Api::V1::ServersController.any_instance.stub(:current_user_id).and_return(member_user_id)
      
      # Member cannot update server
      patch "/api/v1/servers/#{server.id}",
        params: { server: { name: "Unauthorized Update" } }.to_json,
        headers: auth_headers.merge('Content-Type' => 'application/json')
      
      expect(response).to have_http_status(:forbidden)
      error_data = JSON.parse(response.body)
      expect(error_data['error']).to include('Management access denied')
    end
  end

  describe "Error Handling" do
    it "returns appropriate errors for invalid requests" do
      # Test unauthorized access (reset all mocking)
      Api::V1::ServersController.any_instance.unstub(:authorize_request)
      Api::V1::ServersController.any_instance.unstub(:current_user_id)
      
      get '/api/v1/servers'
      expect(response).to have_http_status(:unauthorized)

      # Reset mocking for valid requests
      Api::V1::ServersController.any_instance.stub(:authorize_request).and_return(true)
      Api::V1::ServersController.any_instance.stub(:current_user_id).and_return(mock_user_id)

      # Test invalid server access
      get '/api/v1/servers/99999', headers: auth_headers
      expect(response).to have_http_status(:not_found)

      # Test invalid data creation
      post '/api/v1/servers',
        params: { server: { name: "" } }.to_json,  # Invalid: blank name
        headers: auth_headers.merge('Content-Type' => 'application/json')
      
      expect(response).to have_http_status(:unprocessable_entity)
      error_data = JSON.parse(response.body)
      expect(error_data['errors']).to be_present # Note: using 'errors' not 'success'
    end
  end
end
