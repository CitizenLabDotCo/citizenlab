# frozen_string_literal: true

class WebApi::V1::AnswerEditSerializer < WebApi::V1::BaseSerializer
  set_type :answer_edit

  attributes :reason, :created_at

  attribute :changes, &:answer_changes

  attribute :user_name do |edit, params|
    UserDisplayNameService.new(AppConfiguration.instance, current_user(params)).display_name!(edit.user)
  end
end
