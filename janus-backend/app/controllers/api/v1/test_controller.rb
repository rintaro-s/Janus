class Api::V1::TestController < ApplicationController
  def index
    @tests = Test.all
    render json: @tests.map { |test| 
      {
        id: test.id,
        title: test.description || "Untitled",
        description: test.description,
        created_at: test.created_at
      }
    }
  rescue => e
    Rails.logger.error "Error in test index: #{e.message}"
    render json: { error: "Internal server error" }, status: :internal_server_error
  end

  def create
    @test = Test.create!(test_params)
    render json: {
      id: @test.id,
      title: @test.description || "Untitled",
      description: @test.description,
      created_at: @test.created_at
    }, status: :created
  rescue => e
    Rails.logger.error "Error creating test: #{e.message}"
    render json: { error: e.message }, status: :unprocessable_entity
  end

  private

  def test_params
    params.require(:test).permit(:description)
  end
end
