class Membership < ApplicationRecord
  belongs_to :server

  validates :user_id, presence: true
  validates :role, presence: true, inclusion: { in: %w[owner member admin] }
  validates :user_id, uniqueness: { scope: :server_id }

  scope :owners, -> { where(role: 'owner') }
  scope :members, -> { where(role: 'member') }
  scope :admins, -> { where(role: 'admin') }

  # Check if this membership has admin privileges
  def admin?
    role.in?(%w[owner admin])
  end

  # Check if this membership is owner
  def owner?
    role == 'owner'
  end
end
