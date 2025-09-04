begin
  AUTH0_CONFIG = Rails.application.config_for(:auth0)
rescue => e
  Rails.logger.warn "Auth0 config not found or invalid, using empty config for tests: #{e.message}"
  AUTH0_CONFIG = {}
end

# Only configure OmniAuth if we have valid Auth0 config
if AUTH0_CONFIG.present? && AUTH0_CONFIG["auth0_client_id"].present?
  Rails.application.config.middleware.use OmniAuth::Builder do
    provider(
      :auth0,
      AUTH0_CONFIG["auth0_client_id"],
      AUTH0_CONFIG["auth0_client_secret"],
      AUTH0_CONFIG["auth0_domain"],
      callback_path: "/auth/auth0/callback",
      authorize_params: {
        scope: "openid profile"
      }
    )
  end
else
  Rails.logger.info "Skipping Auth0 OmniAuth configuration (missing config or test environment)"
end
