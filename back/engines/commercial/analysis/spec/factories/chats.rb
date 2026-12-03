# frozen_string_literal: true

FactoryBot.define do
  factory :analysis_chat, class: 'Analysis::Chat' do
    phase
    user
  end
end
