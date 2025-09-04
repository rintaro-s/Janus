require 'rails_helper'

RSpec.describe "Simple API Test", type: :request do
  let(:mock_user_id) { "auth0|test_user_123" }

  before do
    # Mock authentication for tests - use different approach
    # Stub the authorize_request to skip authentication
    Api::V1::ServersController.any_instance.stub(:authorize_request).and_return(true)
    # Stub current_user_id to return our test user
    Api::V1::ServersController.any_instance.stub(:current_user_id).and_return(mock_user_id)
  end

  def auth_headers
    { 'Authorization' => 'Bearer mock_jwt_token' }
  end

  it "creates a server and checks current_user_id in response" do
    post '/api/v1/servers', 
      params: { server: { name: "Test School", description: "Test server" } }.to_json,
      headers: auth_headers.merge('Content-Type' => 'application/json')
    
    puts "Response status: #{response.status}"
    puts "Response body: #{response.body}"
    
    response_data = JSON.parse(response.body)
    puts "Owner ID in response: #{response_data.dig('server', 'owner_id')}"
    puts "Expected: #{mock_user_id}"
    
    expect(response).to have_http_status(:created)
    expect(response_data.dig('server', 'owner_id')).to eq(mock_user_id)
  end
end
