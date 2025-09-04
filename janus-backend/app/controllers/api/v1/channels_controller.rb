class Api::V1::ChannelsController < ApplicationController
  before_action :set_server
  before_action :check_server_access
  before_action :set_channel, only: [:show, :update, :destroy]
  before_action :check_channel_management, only: [:update, :destroy]

  def index
    channels = @server.channels.includes(:posts)
    
    render json: {
      channels: channels.map do |channel|
        {
          id: channel.id,
          name: channel.name,
          description: channel.description,
          server_id: channel.server_id,
          posts_count: channel.posts.count,
          created_at: channel.created_at,
          updated_at: channel.updated_at
        }
      end
    }
  rescue => e
    Rails.logger.error "Error fetching channels for server #{@server.id}: #{e.message}"
    render json: { error: "Failed to fetch channels" }, status: :internal_server_error
  end

  def show
    render json: {
      channel: {
        id: @channel.id,
        name: @channel.name,
        description: @channel.description,
        server_id: @channel.server_id,
        posts_count: @channel.posts.count,
        created_at: @channel.created_at,
        updated_at: @channel.updated_at
      }
    }
  rescue => e
    Rails.logger.error "Error showing channel #{@channel&.id}: #{e.message}"
    render json: { error: "Failed to fetch channel details" }, status: :internal_server_error
  end

  def create
    channel = @server.channels.build(channel_params)

    if channel.save
      render json: {
        channel: {
          id: channel.id,
          name: channel.name,
          description: channel.description,
          server_id: channel.server_id,
          posts_count: 0,
          created_at: channel.created_at,
          updated_at: channel.updated_at
        }
      }, status: :created
    else
      render json: { errors: channel.errors.full_messages }, status: :unprocessable_entity
    end
  rescue => e
    Rails.logger.error "Error creating channel in server #{@server.id}: #{e.message}"
    render json: { error: "Failed to create channel" }, status: :internal_server_error
  end

  def update
    if @channel.update(channel_params)
      render json: {
        channel: {
          id: @channel.id,
          name: @channel.name,
          description: @channel.description,
          server_id: @channel.server_id,
          posts_count: @channel.posts.count,
          created_at: @channel.created_at,
          updated_at: @channel.updated_at
        }
      }
    else
      render json: { errors: @channel.errors.full_messages }, status: :unprocessable_entity
    end
  rescue => e
    Rails.logger.error "Error updating channel #{@channel.id}: #{e.message}"
    render json: { error: "Failed to update channel" }, status: :internal_server_error
  end

  def destroy
    @channel.destroy!
    render json: { message: "Channel deleted successfully" }
  rescue => e
    Rails.logger.error "Error deleting channel #{@channel.id}: #{e.message}"
    render json: { error: "Failed to delete channel" }, status: :internal_server_error
  end

  private

  def set_server
    @server = Server.find(params[:server_id])
  rescue ActiveRecord::RecordNotFound
    render json: { error: "Server not found" }, status: :not_found
  end

  def set_channel
    @channel = @server.channels.find(params[:id])
  rescue ActiveRecord::RecordNotFound
    render json: { error: "Channel not found" }, status: :not_found
  end

  def check_server_access
    unless @server.accessible_by?(current_user_id)
      render json: { error: "Access denied to server" }, status: :forbidden
    end
  end

  def check_channel_management
    unless @channel.manageable_by?(current_user_id)
      render json: { error: "Channel management access denied" }, status: :forbidden
    end
  end

  def channel_params
    params.require(:channel).permit(:name, :description)
  end

  def current_user_id
    @current_user&.dig('sub') || 'anonymous'
  end
end
