require 'rails_helper'

RSpec.describe "Api::V1::Servers", type: :request do
  describe "GET /index" do
    it "returns http success" do
      get "/api/v1/servers/index"
      expect(response).to have_http_status(:success)
    end
  end

  describe "GET /show" do
    it "returns http success" do
      get "/api/v1/servers/show"
      expect(response).to have_http_status(:success)
    end
  end

  describe "GET /create" do
    it "returns http success" do
      get "/api/v1/servers/create"
      expect(response).to have_http_status(:success)
    end
  end

  describe "GET /update" do
    it "returns http success" do
      get "/api/v1/servers/update"
      expect(response).to have_http_status(:success)
    end
  end

  describe "GET /destroy" do
    it "returns http success" do
      get "/api/v1/servers/destroy"
      expect(response).to have_http_status(:success)
    end
  end

end
