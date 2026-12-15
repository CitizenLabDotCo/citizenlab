# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # The auto-insights of a phase's Insights (see PhaseAutoInsightsService),
      # counted over the phase's ideas as Manage lists them (see ListedInputs).
      class PhaseAutoInsightsController < ApplicationController
        include ListedInputs

        skip_after_action :verify_policy_scoped
        before_action :set_phase

        # The findings, and what the comparison can show.
        def show
          findings = service.enough_participants? ? service.findings : []

          render json: PhaseAutoInsightsSerializer.new(
            @phase,
            params: jsonapi_serializer_params.merge(service:, findings:)
          ).serializable_hash
        end

        # The comparison of the auto tags by one demographic question.
        def heatmap
          unit = params.require(:unit)
          return error(:unit, :inclusion) if service.units.exclude?(unit)

          custom_field = service.custom_fields.find { |field| field.id == params.require(:custom_field_id) }
          return error(:custom_field_id, :inclusion) if !custom_field

          render json: PhaseAutoInsightsHeatmapSerializer.new(
            @phase,
            params: jsonapi_serializer_params.merge(
              unit:,
              custom_field:,
              tags: service.tags,
              cells: service.heatmap(unit:, custom_field:),
              bins: service.bins(custom_field)
            )
          ).serializable_hash
        end

        private

        def set_phase
          @phase = Phase.find(params[:phase_id])
          authorize @phase, policy_class: PhaseAutoInsightsPolicy
        end

        def service
          @service ||= PhaseAutoInsightsService.new(@phase, Idea.where(id: listed_input_ids(@phase.project, manage_filters)))
        end

        # The ideas of the phase's Manage list without filters. Ideation lists
        # the ideas of the phase and of later phases they were carried into.
        def manage_filters
          {
            'projects' => [@phase.project_id],
            'phase' => @phase.id,
            'transitive' => @phase.participation_method == 'ideation'
          }
        end

        def error(attribute, code)
          render json: { errors: { attribute => [{ error: code }] } }, status: :unprocessable_entity
        end
      end
    end
  end
end
