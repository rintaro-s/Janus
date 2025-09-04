class Api::V1::PostsController < ApplicationController
  before_action :set_server_and_channel
  before_action :check_channel_access
  before_action :set_post, only: [:show, :update, :destroy]
  before_action :check_post_management, only: [:update, :destroy]

  def index
    posts = @channel.posts.recent.limit(50) # Limit to prevent large responses
    
    render json: {
      posts: posts.map do |post|
        {
          id: post.id,
          content: post.content,
          author_id: post.author_id,
          author_display_name: post.author_display_name,
          channel_id: post.channel_id,
          created_at: post.created_at,
          updated_at: post.updated_at,
          manageable: post.manageable_by?(current_user_id)
        }
      end,
      pagination: {
        total: @channel.posts.count,
        limit: 50,
        has_more: @channel.posts.count > 50
      }
    }
  rescue => e
    Rails.logger.error "Error fetching posts for channel #{@channel.id}: #{e.message}"
    render json: { error: "Failed to fetch posts" }, status: :internal_server_error
  end

  def show
    render json: {
      post: {
        id: @post.id,
        content: @post.content,
        author_id: @post.author_id,
        author_display_name: @post.author_display_name,
        channel_id: @post.channel_id,
        created_at: @post.created_at,
        updated_at: @post.updated_at,
        manageable: @post.manageable_by?(current_user_id)
      }
    }
  rescue => e
    Rails.logger.error "Error showing post #{@post&.id}: #{e.message}"
    render json: { error: "Failed to fetch post details" }, status: :internal_server_error
  end

  def create
    post = @channel.posts.build(post_params.merge(author_id: current_user_id))

    if post.save
      render json: {
        post: {
          id: post.id,
          content: post.content,
          author_id: post.author_id,
          author_display_name: post.author_display_name,
          channel_id: post.channel_id,
          created_at: post.created_at,
          updated_at: post.updated_at,
          manageable: true # User just created it
        }
      }, status: :created
    else
      render json: { errors: post.errors.full_messages }, status: :unprocessable_entity
    end
  rescue => e
    Rails.logger.error "Error creating post in channel #{@channel.id}: #{e.message}"
    render json: { error: "Failed to create post" }, status: :internal_server_error
  end

  def update
    if @post.update(post_params)
      render json: {
        post: {
          id: @post.id,
          content: @post.content,
          author_id: @post.author_id,
          author_display_name: @post.author_display_name,
          channel_id: @post.channel_id,
          created_at: @post.created_at,
          updated_at: @post.updated_at,
          manageable: @post.manageable_by?(current_user_id)
        }
      }
    else
      render json: { errors: @post.errors.full_messages }, status: :unprocessable_entity
    end
  rescue => e
    Rails.logger.error "Error updating post #{@post.id}: #{e.message}"
    render json: { error: "Failed to update post" }, status: :internal_server_error
  end

  def destroy
    @post.destroy!
    render json: { message: "Post deleted successfully" }
  rescue => e
    Rails.logger.error "Error deleting post #{@post.id}: #{e.message}"
    render json: { error: "Failed to delete post" }, status: :internal_server_error
  end

  private

  def set_server_and_channel
    @server = Server.find(params[:server_id])
    @channel = @server.channels.find(params[:channel_id])
  rescue ActiveRecord::RecordNotFound
    render json: { error: "Server or channel not found" }, status: :not_found
  end

  def set_post
    @post = @channel.posts.find(params[:id])
  rescue ActiveRecord::RecordNotFound
    render json: { error: "Post not found" }, status: :not_found
  end

  def check_channel_access
    unless @channel.accessible_by?(current_user_id)
      render json: { error: "Access denied to channel" }, status: :forbidden
    end
  end

  def check_post_management
    unless @post.manageable_by?(current_user_id)
      render json: { error: "Post management access denied" }, status: :forbidden
    end
  end

  def post_params
    params.require(:post).permit(:content)
  end

  def current_user_id
    @current_user&.dig('sub') || 'anonymous'
  end
end
