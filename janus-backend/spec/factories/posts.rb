FactoryBot.define do
  factory :post do
    content { "MyText" }
    author_id { "MyString" }
    channel { nil }
  end
end
