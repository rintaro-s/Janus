class CreateChannels < ActiveRecord::Migration[8.0]
  def change
    create_table :channels do |t|
      t.string :name, null: false
      t.text :description
      t.references :server, null: false, foreign_key: true

      t.timestamps
    end

    # Don't add server_id index as it's already created by references
    add_index :channels, [:server_id, :name], unique: true
  end
end
