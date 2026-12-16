# frozen_string_literal: true

module AdminApi
  module V2
    class CommunityMonitorCommentsController < BaseController
      before_action { verify_caller_kind('compass') }
      before_action { verify_tenant_in_path(params[:tenant_id]) }

      # GET /admin_api/v2/tenants/:tenant_id/community_monitor/questions/:question_id/comments?period=2026-Q4&feeling=negative&page=2
      def index
        render json: CommunityMonitorComments.new(**params.permit(:question_id, :period, :feeling, :page).to_h.symbolize_keys).to_h
      rescue CommunityMonitorComments::Refused => e
        render_error (e.code == 'not_found' ? :not_found : :unprocessable_entity), e.code
      end
    end
  end
end
