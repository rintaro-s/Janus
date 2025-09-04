require 'rails_helper'

RSpec.describe "Debug Membership Test", type: :request do
  let(:mock_user_id) { "auth0|test_user_123" }
  let!(:server) { Server.create!(name: "Test Server", description: "Test", owner_id: mock_user_id) }
  let!(:owner_membership) { Membership.create!(server: server, user_id: mock_user_id, role: 'owner') }

  before do
    # Mock authentication for tests
    Api::V1::MembershipsController.any_instance.stub(:authorize_request).and_return(true)
    Api::V1::MembershipsController.any_instance.stub(:current_user_id).and_return(mock_user_id)
  end

  def auth_headers
    { 'Authorization' => 'Bearer mock_jwt_token' }
  end

  it "tests membership listing" do
    get "/api/v1/servers/#{server.id}/memberships", headers: auth_headers
    
    puts "Response status: #{response.status}"
    puts "Response body: #{response.body}"
    
    if response.status == 500
      puts "Server error occurred. Check logs for details."
    end
  end
end
