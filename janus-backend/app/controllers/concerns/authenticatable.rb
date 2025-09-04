require "openssl"
require "base64"

module Authenticatable
  extend ActiveSupport::Concern

  included do
    before_action :authorize_request
  end

  def authenticate_request!
    authorize_request
  end

  def current_user_id
    user_id = @current_user&.dig("sub")
    Rails.logger.debug "current_user_id called: @current_user=#{@current_user.inspect}, returning=#{user_id.inspect}"
    user_id || "anonymous"
  end

  private

  def authorize_request
    token = request.headers["Authorization"]&.split(" ")&.last

    if token.nil? || token.empty?
      render json: { error: "Authorization token required" }, status: :unauthorized
      return
    end

    begin
      header = JWT.decode(token, nil, false).last

      jwks = jwks_loader

      key_data = jwks.find { |k| k[:kid] == header["kid"] }
      unless key_data
        Rails.logger.error "JWT key not found for kid: #{header['kid']}"
        render json: { error: "Invalid token key" }, status: :unauthorized
        return
      end

      cert_text = "-----BEGIN CERTIFICATE-----\n#{key_data[:x5c].first}\n-----END CERTIFICATE-----"
      certificate = OpenSSL::X509::Certificate.new(cert_text)
      public_key = certificate.public_key

      # Decode without automatic audience verification so we can handle string|array aud values
      decoded_token = JWT.decode(token, public_key, true, {
        algorithms: ["RS256"],
        verify_iss: true,
        iss: ENV["AUTH0_ISSUER_BASE_URL"]&.chomp("/") + "/"
      })
      payload = decoded_token[0]

      # Log aud/iss for debugging (no secrets)
      Rails.logger.debug "JWT payload aud=#{payload['aud'].inspect} iss=#{payload['iss'].inspect} sub=#{payload['sub'].inspect}"

      # Check token expiration
      if payload["exp"] && Time.at(payload["exp"]) < Time.now
        Rails.logger.warn "Expired token used"
        render json: { error: "Token has expired" }, status: :unauthorized
        return
      end

      # Check audience (support string or array)
      expected_aud = ENV["AUTH0_AUDIENCE"]
      actual_aud = payload["aud"]
      valid_aud = if actual_aud.is_a?(Array)
        actual_aud.include?(expected_aud)
      else
        actual_aud == expected_aud
      end

      unless valid_aud
        Rails.logger.error "Invalid audience: expected #{expected_aud}, got #{actual_aud.inspect}"
        render json: { error: "Invalid token audience" }, status: :unauthorized
        return
      end

      @current_user = payload
      Rails.logger.info "User authenticated: #{payload['sub']}"
    rescue JWT::ExpiredSignature
      Rails.logger.warn "JWT expired"
      render json: { error: "Token has expired" }, status: :unauthorized
    rescue JWT::InvalidAudienceError
      Rails.logger.error "JWT invalid audience"
      render json: { error: "Invalid token audience" }, status: :unauthorized
    rescue JWT::InvalidIssuerError
      Rails.logger.error "JWT invalid issuer"
      render json: { error: "Invalid token issuer" }, status: :unauthorized
    rescue JWT::DecodeError => e
      Rails.logger.error "JWT decode error: #{e.message}"
      render json: { error: "Invalid token: #{e.message}" }, status: :unauthorized
    rescue => e
      Rails.logger.error "Authentication error: #{e.message}"
      render json: { error: "Authentication failed" }, status: :unauthorized
    end
  end

  def jwks_loader
    @jwks ||= begin
      jwks_uri = ENV["AUTH0_JWKS_URI"]
      unless jwks_uri
        Rails.logger.error "AUTH0_JWKS_URI environment variable not set"
        raise "JWKS URI not configured"
      end

      Rails.logger.info "Fetching JWKS from: #{jwks_uri}"
      jwks_raw = Net::HTTP.get(URI(jwks_uri))
      jwks_keys = JSON.parse(jwks_raw)["keys"]

      jwks_keys.map do |key|
        {
          kid: key["kid"],
          x5c: key["x5c"]
        }
      end
    rescue => e
      Rails.logger.error "Failed to load JWKS: #{e.message}"
      raise "Failed to load JWKS"
    end
  end
end
