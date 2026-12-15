# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # The auto tags of a phase (see PhaseAutoTags), for the input manager,
      # with the taggings of the inputs it shows (`idea_ids`).
      class PhaseAutoTagsController < ApplicationController
        skip_after_action :verify_policy_scoped
        before_action :set_phase

        def index
          auto_tags = PhaseAutoTags.new(@phase)
          analysis = auto_tags.analysis
          tags = auto_tags.tags.to_a
          counts = analysis ? TagCounter.new(analysis, tags:).counts_by_tag : {}
          taggings = Tagging.where(tag: tags, input_id: Array(params[:idea_ids])).order(:created_at, :id)

          render json: AutoTagSerializer.new(
            tags,
            params: { counts: },
            meta: {
              analysis_id: analysis&.id,
              taggings: taggings.map { |tagging| { id: tagging.id, input_id: tagging.input_id, tag_id: tagging.tag_id } }
            }
          ).serializable_hash
        end

        private

        def set_phase
          @phase = Phase.find(params[:phase_id])
          authorize @phase, :show?, policy_class: PhaseMainAnalysisPolicy
        end
      end
    end
  end
end
