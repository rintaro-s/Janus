class Channel < ApplicationRecord
  belongs_to :server
  has_many :posts, dependent: :destroy

  validates :name, presence: true, length: { maximum: 50 }
  validates :description, length: { maximum: 500 }
  validates :name, uniqueness: { scope: :server_id }

  # Check if user can access the channel (must be server member/owner)
  def accessible_by?(user_id)
    server.accessible_by?(user_id)
  end

  # Check if user can manage the channel (server owner only)
  def manageable_by?(user_id)
    server.manageable_by?(user_id)
  end
end
