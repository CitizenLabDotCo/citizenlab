# frozen_string_literal: true

FactoryBot.define do
  factory :analysis_chat, class: 'Analysis::Chat' do
    phase
    user
    name { 'What do people ask for most?' }
  end
end
