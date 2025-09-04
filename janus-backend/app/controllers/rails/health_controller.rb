module Rails
  class HealthController < ActionController::API
    # GET /up
    def show
      # Basic checks: app booted + DB reachable
      begin
        ActiveRecord::Base.connection.execute('SELECT 1')
        render json: { status: 'ok' }, status: :ok
      rescue => e
        Rails.logger.error "Health check DB failed: #{e.message}"
        render json: { status: 'fail', error: e.message }, status: :service_unavailable
      end
    end
  end
end
