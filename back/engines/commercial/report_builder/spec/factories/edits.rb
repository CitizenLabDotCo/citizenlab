# frozen_string_literal: true

FactoryBot.define do
  factory :report_edit, class: 'ReportBuilder::Edit' do
    report
    user
    source { 'human' }
    kind { 'content' }
  end
end
