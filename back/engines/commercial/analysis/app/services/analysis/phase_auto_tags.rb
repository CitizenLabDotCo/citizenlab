# frozen_string_literal: true

module Analysis
  # The auto tags of a phase: the tags of its main analysis (see
  # MainAnalysisFinder), which Auto-tag puts on its inputs. The example tags a
  # new analysis starts with are left out.
  class PhaseAutoTags
    def initialize(phase)
      @phase = phase
    end

    def analysis
      return @analysis if defined?(@analysis)

      @analysis = MainAnalysisFinder.new(@phase).find
    end

    # In the order they were made.
    def tags
      return Tag.none if !analysis

      analysis.tags.where.not(tag_type: 'onboarding_example').order(:created_at, :id)
    end
  end
end
