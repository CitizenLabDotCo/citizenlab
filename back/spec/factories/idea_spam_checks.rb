# frozen_string_literal: true

FactoryBot.define do
  factory :idea_spam_check do
    idea
    reasons { ['duplicate'] }
  end
end
