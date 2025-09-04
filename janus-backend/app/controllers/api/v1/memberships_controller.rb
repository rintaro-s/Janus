class Api::V1::MembershipsController < ApplicationController
  include Authenticatable
  
  before_action :authenticate_request!
  before_action :set_server
  before_action :set_membership, only: [:update, :destroy]
  before_action :ensure_server_owner!, only: [:create, :update, :destroy]

  # GET /api/v1/servers/:server_id/memberships
  def index
    begin
      memberships = @server.memberships
      
      render json: {
        success: true,
        data: memberships.map do |membership|
          {
            id: membership.id,
            role: membership.role,
            user: {
              id: membership.user_id,
              # In real app, you'd include user name/email from Auth0 or local user table
              external_id: membership.user_id
            },
            created_at: membership.created_at,
            updated_at: membership.updated_at
          }
        end
      }, status: :ok
    rescue => e
      Rails.logger.error "Error fetching memberships for server #{@server.id}: #{e.message}"
      render json: {
        success: false,
        error: "Failed to fetch memberships"
      }, status: :internal_server_error
    end
  end

  # POST /api/v1/servers/:server_id/memberships
  def create
    begin
      user_id = membership_params[:user_id]
      role = membership_params[:role] || 'member'
      
      # Check if membership already exists
      existing_membership = @server.memberships.find_by(user_id: user_id)
      if existing_membership
        return render json: {
          success: false,
          error: "User is already a member of this server"
        }, status: :unprocessable_entity
      end
      
      membership = @server.memberships.build(
        user_id: user_id,
        role: role
      )
      
      if membership.save
        Rails.logger.info "User #{user_id} added to server #{@server.id} as #{role}"
        render json: {
          success: true,
          data: {
            id: membership.id,
            user_id: membership.user_id,
            role: membership.role,
            created_at: membership.created_at
          }
        }, status: :created
      else
        render json: {
          success: false,
          error: "Failed to create membership",
          details: membership.errors.full_messages
        }, status: :unprocessable_entity
      end
    rescue => e
      Rails.logger.error "Error creating membership: #{e.message}"
      render json: {
        success: false,
        error: "Failed to create membership"
      }, status: :internal_server_error
    end
  end

  # PATCH/PUT /api/v1/servers/:server_id/memberships/:id
  def update
    begin
      role = membership_params[:role]
      
      # Prevent removing the last owner
      if @membership.owner? && role != 'owner'
        owner_count = @server.memberships.where(role: 'owner').count
        if owner_count <= 1
          return render json: {
            success: false,
            error: "Cannot remove the last owner of the server"
          }, status: :unprocessable_entity
        end
      end
      
      if @membership.update(role: role)
        Rails.logger.info "Membership #{@membership.id} role updated to #{role}"
        render json: {
          success: true,
          data: {
            id: @membership.id,
            user_id: @membership.user_id,
            role: @membership.role,
            updated_at: @membership.updated_at
          }
        }, status: :ok
      else
        render json: {
          success: false,
          error: "Failed to update membership",
          details: @membership.errors.full_messages
        }, status: :unprocessable_entity
      end
    rescue => e
      Rails.logger.error "Error updating membership #{params[:id]}: #{e.message}"
      render json: {
        success: false,
        error: "Failed to update membership"
      }, status: :internal_server_error
    end
  end

  # DELETE /api/v1/servers/:server_id/memberships/:id
  def destroy
    begin
      # Prevent removing the last owner
      if @membership.owner?
        owner_count = @server.memberships.where(role: 'owner').count
        if owner_count <= 1
          return render json: {
            success: false,
            error: "Cannot remove the last owner of the server"
          }, status: :unprocessable_entity
        end
      end
      
      user_id = @membership.user_id
      @membership.destroy!
      
      Rails.logger.info "User #{user_id} removed from server #{@server.id}"
      render json: {
        success: true,
        message: "Membership removed successfully"
      }, status: :ok
    rescue => e
      Rails.logger.error "Error removing membership #{params[:id]}: #{e.message}"
      render json: {
        success: false,
        error: "Failed to remove membership"
      }, status: :internal_server_error
    end
  end

  private

  def set_server
    @server = Server.find(params[:server_id])
  rescue ActiveRecord::RecordNotFound
    render json: {
      success: false,
      error: "Server not found"
    }, status: :not_found
  end

  def set_membership
    @membership = @server.memberships.find(params[:id])
  rescue ActiveRecord::RecordNotFound
    render json: {
      success: false,
      error: "Membership not found"
    }, status: :not_found
  end

  def ensure_server_owner!
    user_id = current_user_id
    Rails.logger.debug "ensure_server_owner! called: server=#{@server.inspect}, current_user_id=#{user_id}, owned_by=#{@server&.owned_by?(user_id)}"
    unless @server.owned_by?(user_id)
      Rails.logger.warn "Access denied: User #{user_id} is not owner of server #{@server.id}"
      render json: {
        success: false,
        error: "Only server owners can manage memberships"
      }, status: :forbidden
    end
  end

  def membership_params
    params.require(:membership).permit(:user_id, :role)
  end
end
