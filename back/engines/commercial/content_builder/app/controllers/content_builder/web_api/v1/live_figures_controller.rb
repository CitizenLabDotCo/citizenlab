# frozen_string_literal: true

module ContentBuilder
  module WebApi
    module V1
      # Live counts for themed widgets, which any visitor's browser asks for. See
      # ReportBuilder::LiveFigures::Service for what is counted and how long an answer is kept.
      class LiveFiguresController < ::ApplicationController
        SCOPE_TYPES = %w[platform].freeze

        skip_before_action :authenticate_user
        before_action { require_feature!('themed_widgets') }

        def show
          authorize :live_figure, policy_class: LiveFigurePolicy

          unless SCOPE_TYPES.include?(params[:scope_type])
            return render json: { errors: { scope_type: [{ error: 'inclusion' }] } }, status: :unprocessable_entity
          end

          service = ReportBuilder::LiveFigures::Service.new(include_unlisted: params[:include_unlisted] == 'true')
          render json: raw_json(service.platform, type: 'live_figures')
        end
      end
    end
  end
end
