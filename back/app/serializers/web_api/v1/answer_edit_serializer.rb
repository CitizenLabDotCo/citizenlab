# frozen_string_literal: true

# One manager's correction of a survey response's answers, read from its
# `answers_changed` activity.
class WebApi::V1::AnswerEditSerializer < WebApi::V1::BaseSerializer
  set_type :answer_edit

  attribute :acted_at

  attribute :changes do |activity|
    activity.payload['changes']
  end

  attribute :reason do |activity|
    activity.payload['reason']
  end

  attribute :user_name do |activity, params|
    UserDisplayNameService.new(AppConfiguration.instance, current_user(params)).display_name!(activity.user)
  end
end
