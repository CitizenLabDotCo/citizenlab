# frozen_string_literal: true

module AdminApi
  module V2
    class AreasController < BaseController
      before_action { verify_caller_kind('compass') }
      before_action { verify_tenant_in_path(params[:tenant_id]) }

      # GET /admin_api/v2/tenants/:tenant_id/areas
      def index
        render json: AreaList.new.to_h
      end
    end
  end
end
