class Server < ApplicationRecord
  has_many :channels, dependent: :destroy
  has_many :memberships, dependent: :destroy
  has_many :posts, through: :channels

  validates :name, presence: true, length: { maximum: 100 }
  validates :owner_id, presence: true
  validates :description, length: { maximum: 1000 }

  # Check if user is owner of the server
  def owned_by?(user_id)
    owner_id == user_id
  end

  # Check if user is member of the server
  def member?(user_id)
    memberships.exists?(user_id: user_id)
  end

  # Check if user can access the server (owner or member)
  def accessible_by?(user_id)
    owned_by?(user_id) || member?(user_id)
  end

  # Get user's role in the server
  def user_role(user_id)
    return 'owner' if owned_by?(user_id)
    membership = memberships.find_by(user_id: user_id)
    membership&.role
  end

  # Check if user can manage the server (owner only)
  def manageable_by?(user_id)
    owned_by?(user_id)
  end
end
