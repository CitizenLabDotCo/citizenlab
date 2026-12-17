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

      # POST /admin_api/v2/tenants/:tenant_id/projects
      # The person in `act` pushed the plan: `pusher` says whether they became a moderator, got an invitation, or neither.
      def create
        pushed = ProjectPush.new(project_params, pusher: pusher).call
        render status: :created, json: { project: ProjectList.new(ids: [pushed[:project]]).to_h[:projects].first, pusher: pushed[:pusher] }
      rescue Refused => e
        render_error :unprocessable_entity, e.code, details: e.details
      end

      private

      # ProjectPush refuses each attribute it does not know.
      def project_params
        project = params[:project]
        project.respond_to?(:to_unsafe_h) ? project.to_unsafe_h : {}
      end

      def pusher
        act = service_token.claims['act']
        act.is_a?(Hash) && act['type'] == 'user' ? act.slice('email', 'name') : {}
      end
    end
  end
end
