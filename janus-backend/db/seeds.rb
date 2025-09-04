# This file should ensure the existence of records required to run the application in every environment (production,
# development, test). The code here should be idempotent so that it can be executed at any point in every environment.
# The data can then be loaded with the bin/rails db:seed command (or created alongside the database with db:setup).

# Only create sample data in development environment
if Rails.env.development?
  puts "Creating sample data for development..."

  # Sample user IDs (these would come from Auth0 in real usage)
  owner_user_id = "auth0|sample_owner_123"
  member_user_id_1 = "auth0|sample_member_456"
  member_user_id_2 = "auth0|sample_member_789"
  admin_user_id = "auth0|sample_admin_999"

  # Create sample servers
  school_server = Server.find_or_create_by!(name: "東京工業大学") do |server|
    server.description = "東京工業大学の学生・教職員向けコミュニティ"
    server.owner_id = owner_user_id
  end

  club_server = Server.find_or_create_by!(name: "プログラミング研究会") do |server|
    server.description = "プログラミングを学び合うサークル"
    server.owner_id = owner_user_id
  end

  # Create memberships
  Membership.find_or_create_by!(server: school_server, user_id: owner_user_id) { |m| m.role = 'owner' }
  Membership.find_or_create_by!(server: school_server, user_id: admin_user_id) { |m| m.role = 'admin' }
  Membership.find_or_create_by!(server: school_server, user_id: member_user_id_1) { |m| m.role = 'member' }
  Membership.find_or_create_by!(server: school_server, user_id: member_user_id_2) { |m| m.role = 'member' }

  Membership.find_or_create_by!(server: club_server, user_id: owner_user_id) { |m| m.role = 'owner' }
  Membership.find_or_create_by!(server: club_server, user_id: member_user_id_1) { |m| m.role = 'admin' }
  Membership.find_or_create_by!(server: club_server, user_id: member_user_id_2) { |m| m.role = 'member' }

  # Create channels for school server
  general_channel = Channel.find_or_create_by!(server: school_server, name: "一般") do |channel|
    channel.description = "一般的な話題用チャンネル"
  end

  announcements_channel = Channel.find_or_create_by!(server: school_server, name: "お知らせ") do |channel|
    channel.description = "重要なお知らせ専用"
  end

  study_channel = Channel.find_or_create_by!(server: school_server, name: "勉強相談") do |channel|
    channel.description = "授業や研究について相談"
  end

  # Create channels for club server
  club_general_channel = Channel.find_or_create_by!(server: club_server, name: "雑談") do |channel|
    channel.description = "自由な雑談スペース"
  end

  tech_channel = Channel.find_or_create_by!(server: club_server, name: "技術共有") do |channel|
    channel.description = "プログラミング技術の共有"
  end

  # Create sample posts (only if they don't exist)
  if general_channel.posts.empty?
    Post.create!(
      channel: general_channel,
      author_id: owner_user_id,
      content: "東京工業大学コミュニティへようこそ！自由に交流しましょう。"
    )
  end

  if announcements_channel.posts.empty?
    Post.create!(
      channel: announcements_channel,
      author_id: admin_user_id,
      content: "【重要】新学期のオリエンテーションについて\n\n4月5日（月）9:00より、新入生オリエンテーションを開催します。"
    )
  end

  if study_channel.posts.where(author_id: member_user_id_1).empty?
    Post.create!(
      channel: study_channel,
      author_id: member_user_id_1,
      content: "線形代数の課題で困っています。行列の固有値の求め方を教えてください。"
    )

    Post.create!(
      channel: study_channel,
      author_id: member_user_id_2,
      content: "研究室配属について質問があります。希望調査はいつまでですか？"
    )
  end

  if club_general_channel.posts.empty?
    Post.create!(
      channel: club_general_channel,
      author_id: owner_user_id,
      content: "プログラミング研究会へようこそ！今日から一緒に学んでいきましょう。"
    )
  end

  if tech_channel.posts.empty?
    Post.create!(
      channel: tech_channel,
      author_id: member_user_id_1,
      content: "Railsの便利なgemを見つけました！devise認証が簡単に実装できます。"
    )

    Post.create!(
      channel: tech_channel,
      author_id: member_user_id_2,
      content: "React Hooksについて勉強中です。useEffectの使い方で迷っています。"
    )
  end

  puts "Sample data created successfully!"
  puts "Created:"
  puts "- #{Server.count} servers"
  puts "- #{Membership.count} memberships"
  puts "- #{Channel.count} channels"
  puts "- #{Post.count} posts"
else
  puts "Skipping sample data creation (not in development environment)"
end
