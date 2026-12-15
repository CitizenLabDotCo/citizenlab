# frozen_string_literal: true

module AdminApi
  module V2
    class CommunityMonitorHealthController < BaseController
      before_action { verify_caller_kind('compass') }
      before_action { verify_tenant_in_path(params[:tenant_id]) }

      # GET /admin_api/v2/tenants/:tenant_id/community_monitor/health
      def show
        render json: { health: CommunityMonitorHealth.new.to_a }
      end
    end
  end
end
