# frozen_string_literal: true

FactoryBot.define do
  factory :idea_source do
    idea
    entry_point { 'direct_link' }
  end
end
