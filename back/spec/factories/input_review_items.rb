# frozen_string_literal: true

FactoryBot.define do
  factory :input_review_item do
    association :phase, factory: :native_survey_phase
    channel { 'whatsapp' }
    kind { 'structured' }
    raw_text { 'I cycle to work. Fix the roads please.' }
    from_label { 'Voicemail, 0:48' }
    received_at { 1.day.ago }
  end
end
