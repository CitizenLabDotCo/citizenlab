# frozen_string_literal: true

module AdminApi
  module V2
    class CommunityMonitorSurveysController < BaseController
      before_action { verify_caller_kind('compass') }
      before_action { verify_tenant_in_path(params[:tenant_id]) }

      # GET /admin_api/v2/tenants/:tenant_id/community_monitor/survey
      def show
        render json: { survey: CommunityMonitorSurvey.new.to_h }
      end

      # PATCH /admin_api/v2/tenants/:tenant_id/community_monitor/survey
      def update
        CommunityMonitorSurveyChange.new(survey_params, activity_payload: asked_by).call
        render json: { survey: CommunityMonitorSurvey.new.to_h }
      rescue CommunityMonitorSurveyChange::Refused => e
        render_error (e.code == 'stale' ? :conflict : :unprocessable_entity), e.code, details: e.details
      end

      private

      # CommunityMonitorSurveyChange refuses each attribute it does not know.
      def survey_params
        survey = params[:survey]
        survey.respond_to?(:to_unsafe_h) ? survey.to_unsafe_h : {}
      end

      # Not the address of the person in `act`: an activity is kept and published.
      def asked_by
        act = service_token.claims['act']
        { caller: service_token.issuer, subject: service_token.subject, actor: act.is_a?(Hash) ? act['type'] : nil }
      end
    end
  end
end
