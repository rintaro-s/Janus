class CreateServers < ActiveRecord::Migration[8.0]
  def change
    create_table :servers do |t|
      t.string :name, null: false
      t.text :description
      t.string :owner_id, null: false

      t.timestamps
    end

    add_index :servers, :owner_id
    add_index :servers, :name
  end
end
