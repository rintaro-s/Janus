class CreateMemberships < ActiveRecord::Migration[8.0]
  def change
    create_table :memberships do |t|
      t.string :user_id, null: false
      t.references :server, null: false, foreign_key: true
      t.string :role, null: false, default: 'member'

      t.timestamps
    end

    add_index :memberships, [:user_id, :server_id], unique: true
    add_index :memberships, :user_id
    # Don't add server_id index as it's already created by references
  end
end
