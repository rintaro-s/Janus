class Post < ApplicationRecord
  belongs_to :channel

  validates :content, presence: true, length: { maximum: 2000 }
  validates :author_id, presence: true

  scope :recent, -> { order(created_at: :desc) }

  # Check if user can view the post (must be channel/server member)
  def viewable_by?(user_id)
    channel.accessible_by?(user_id)
  end

  # Check if user can edit/delete the post (author or server owner)
  def manageable_by?(user_id)
    author_id == user_id || channel.server.manageable_by?(user_id)
  end

  # Get author info (for display purposes)
  def author_display_name
    # This could be enhanced to fetch from user service
    author_id
  end
end
