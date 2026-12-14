# frozen_string_literal: true

module AdminApi
  module V2
    # The Community Monitor survey of the tenant of the token, for a linked
    # service that connects its own data to the questions.
    class CommunityMonitorSurveysController < BaseController
      before_action { verify_caller_kind('compass') }
      before_action { verify_tenant_in_path(params[:tenant_id]) }

      # GET /admin_api/v2/tenants/:tenant_id/community_monitor/survey
      def show
        render json: { survey: CommunityMonitorSurvey.new.to_h }
      end
    end
  end
end
