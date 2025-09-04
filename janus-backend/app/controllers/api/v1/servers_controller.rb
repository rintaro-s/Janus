class Api::V1::ServersController < ApplicationController
  before_action :set_server, only: [:show, :update, :destroy]
  before_action :check_server_access, only: [:show]
  before_action :check_server_management, only: [:update, :destroy]

  def index
    # Get servers where user is owner or member
    user_id = current_user_id
    owned_servers = Server.where(owner_id: user_id)
    member_servers = Server.joins(:memberships).where(memberships: { user_id: user_id })
    servers = (owned_servers + member_servers).uniq

    render json: {
      servers: servers.map do |server|
        {
          id: server.id,
          name: server.name,
          description: server.description,
          owner_id: server.owner_id,
          role: server.user_role(user_id),
          created_at: server.created_at,
          updated_at: server.updated_at
        }
      end
    }
  rescue => e
    Rails.logger.error "Error fetching servers: #{e.message}"
    render json: { error: "Failed to fetch servers" }, status: :internal_server_error
  end

  def show
    render json: {
      server: {
        id: @server.id,
        name: @server.name,
        description: @server.description,
        owner_id: @server.owner_id,
        role: @server.user_role(current_user_id),
        created_at: @server.created_at,
        updated_at: @server.updated_at,
        channels_count: @server.channels.count,
        members_count: @server.memberships.count + 1 # +1 for owner
      }
    }
  rescue => e
    Rails.logger.error "Error showing server #{@server&.id}: #{e.message}"
    render json: { error: "Failed to fetch server details" }, status: :internal_server_error
  end

  def create
    user_id = current_user_id
    server = Server.new(server_params.merge(owner_id: user_id))

    if server.save
      render json: {
        server: {
          id: server.id,
          name: server.name,
          description: server.description,
          owner_id: server.owner_id,
          role: 'owner',
          created_at: server.created_at,
          updated_at: server.updated_at
        }
      }, status: :created
    else
      render json: { errors: server.errors.full_messages }, status: :unprocessable_entity
    end
  rescue => e
    Rails.logger.error "Error creating server: #{e.message}"
    render json: { error: "Failed to create server" }, status: :internal_server_error
  end

  def update
    if @server.update(server_params)
      render json: {
        server: {
          id: @server.id,
          name: @server.name,
          description: @server.description,
          owner_id: @server.owner_id,
          role: @server.user_role(current_user_id),
          created_at: @server.created_at,
          updated_at: @server.updated_at
        }
      }
    else
      render json: { errors: @server.errors.full_messages }, status: :unprocessable_entity
    end
  rescue => e
    Rails.logger.error "Error updating server #{@server.id}: #{e.message}"
    render json: { error: "Failed to update server" }, status: :internal_server_error
  end

  def destroy
    @server.destroy!
    render json: { message: "Server deleted successfully" }
  rescue => e
    Rails.logger.error "Error deleting server #{@server.id}: #{e.message}"
    render json: { error: "Failed to delete server" }, status: :internal_server_error
  end

  private

  def set_server
    @server = Server.find(params[:id])
  rescue ActiveRecord::RecordNotFound
    render json: { error: "Server not found" }, status: :not_found
  end

  def check_server_access
    unless @server.accessible_by?(current_user_id)
      render json: { error: "Access denied" }, status: :forbidden
    end
  end

  def check_server_management
    unless @server.manageable_by?(current_user_id)
      render json: { error: "Management access denied" }, status: :forbidden
    end
  end

  def server_params
    params.require(:server).permit(:name, :description)
  end

  def current_user_id
    # Extract user ID from JWT payload set by Authenticatable concern
    @current_user&.dig('sub') || 'anonymous'
  end
end
