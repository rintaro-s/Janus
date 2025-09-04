class CreatePosts < ActiveRecord::Migration[8.0]
  def change
    create_table :posts do |t|
      t.text :content, null: false
      t.string :author_id, null: false
      t.references :channel, null: false, foreign_key: true

      t.timestamps
    end

    # Don't add channel_id index as it's already created by references
    add_index :posts, :author_id
    add_index :posts, :created_at
  end
end
