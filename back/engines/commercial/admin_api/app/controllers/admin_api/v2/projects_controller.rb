# frozen_string_literal: true

module AdminApi
  module V2
    class ProjectsController < BaseController
      before_action { verify_caller_kind('compass') }
      before_action { verify_tenant_in_path(params[:tenant_id]) }

      # GET /admin_api/v2/tenants/:tenant_id/projects?page=2&search=park
      # GET /admin_api/v2/tenants/:tenant_id/projects?ids[]=...&ids[]=...
      def index
        render json: ProjectList.new(ids: params.key?(:ids) ? params[:ids] : nil, page: params[:page], search: params[:search]).to_h
      rescue Refused => e
        render_error :unprocessable_entity, e.code
      end
    end
  end
end
