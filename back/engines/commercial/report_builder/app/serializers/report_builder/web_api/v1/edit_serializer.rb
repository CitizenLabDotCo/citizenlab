# frozen_string_literal: true

module ReportBuilder
  module WebApi
    module V1
      class EditSerializer < ::WebApi::V1::BaseSerializer
        set_type :report_edit

        attributes :source, :kind

        attribute :started_at, &:created_at
        attribute :ended_at, &:updated_at

        attribute :user_name do |object, params|
          UserDisplayNameService.new(AppConfiguration.instance, current_user(params)).display_name!(object.user)
        end

        belongs_to :user, record_type: :user, serializer: ::WebApi::V1::UserSerializer
      end
    end
  end
end
