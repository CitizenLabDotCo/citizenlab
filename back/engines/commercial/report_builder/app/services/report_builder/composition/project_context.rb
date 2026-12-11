# frozen_string_literal: true

module ReportBuilder
  module Composition
    # The facts about a project that the report composer is allowed to write from,
    # and the record ids it is allowed to point a chart at.
    #
    # Rendered as plain text for the prompt rather than JSON: it is read by a model,
    # not parsed, and prose costs fewer tokens than quoted keys.
    #
    # The ids matter as much as the prose. A chart widget takes a project, phase,
    # survey question or registration field id, and the query behind it raises on an
    # id that does not exist — so the model is given the real ones here and held to
    # them by +allowed_ids+.
    class ProjectContext
      # Question types the survey result widget can chart. Mirrors
      # SURVEY_QUESTION_INPUT_TYPES in the report builder's frontend constants.
      CHARTABLE_QUESTION_TYPES = %w[
        select multiselect linear_scale rating multiselect_image matrix_linear_scale
        sentiment_linear_scale ranking point line polygon text multiline_text
      ].freeze

      # Registration field types the demographics widget can chart. Mirrors
      # INPUT_TYPES in the demographics widget's settings.
      CHARTABLE_FIELD_TYPES = %w[select number].freeze

      # A phase description is where a council publishes results and decisions, so it
      # is given whole when it is short and cut when it is a page of its own.
      MAX_PHASE_DESCRIPTION_CHARS = 2500

      MAX_EVENTS = 20

      # Methods whose participation happens somewhere the reporting data cannot see.
      METHODS_WITHOUT_DATA = %w[survey document_annotation].freeze

      # @param phase [Phase, nil] the one phase the report is about, when it is a
      #   phase report. A project report covers every phase and passes nil.
      # @param today [Date] the day the report is written, in the platform's time zone.
      def initialize(project, locale:, phase: nil, today: AppConfiguration.timezone.today)
        @project = project
        @locale = locale
        @phase = phase
        @today = today
      end

      attr_reader :today

      def to_prompt_text
        <<~TEXT
          Today: #{@today.iso8601}. This is the date the report is generated on. Anything
          dated before it has already happened.

          Project: #{localize(@project.title_multiloc)}
          #{scope_line}
          Project period: #{project_period}
          startAt: #{period_bounds.first || '(unknown)'}
          endAt: #{period_bounds.last || 'null'}

          Project description (verbatim from the platform, may be empty):
          #{description.presence || '(none)'}

          ## What the organisation has already published

          Read this before you write a finding, a gap or a next step. A result, a
          decision or an update that is published here has happened. These texts were
          written at the time: a date in them that lies before today has passed, even
          where the text still speaks of it as coming.

          Phase descriptions, as residents see them on the project page:
          #{phase_description_lines.presence || '(none)'}

          Official replies to ideas and proposals:
          #{official_feedback_lines}

          Events:
          #{event_lines.presence || '(none)'}

          ## Ids you may use

          Never invent an id. A widget may only carry ids from this list; anything else
          is rejected. If a list below is empty, the widget that needs it has nothing to
          show and must be left out of the report.

          projectId: #{@project.id}

          Phases (phaseId), in order:
          #{phase_lines}

          Survey questions you may chart (questionId), with the phase they belong to:
          #{survey_question_lines.presence || '(none — leave the survey widget out)'}

          Registration fields you may chart (customFieldId):
          #{demographic_field_lines.presence || '(none — leave the demographics widget out)'}
        TEXT
      end

      # @return [Array<String>] the title of every phase, as the report should name it.
      def phase_titles
        phases.map { |phase| localize(phase.title_multiloc) }.compact_blank
      end

      # The id values each widget prop may carry, for the validator to enforce.
      # @return [Hash{String => Array<String>}]
      def allowed_ids
        {
          'projectId' => [@project.id],
          'phaseId' => phases.map(&:id),
          'questionId' => survey_questions.values.flatten.map(&:id),
          'customFieldId' => demographic_fields.map(&:id)
        }
      end

      def survey_questions?
        survey_questions.values.any?(&:present?)
      end

      def demographic_fields?
        demographic_fields.any?
      end

      # The phases whose ideas the "most reacted ideas" widget can rank.
      def ideation_phase?
        phases.any? { |phase| phase.participation_method == 'ideation' }
      end

      private

      def phases
        @phases ||= @project.phases.to_a
      end

      def scope_line
        return 'The report covers the whole project, all phases together.' if @phase.nil?

        "Reported phase: #{localize(@phase.title_multiloc)} " \
          "(#{@phase.participation_method}), #{phase_period(@phase)}"
      end

      def localize(multiloc)
        return '' if multiloc.blank?

        multiloc[@locale].presence || multiloc.values.find(&:present?).to_s
      end

      # A project's description lives in its page-builder layout, not on the record;
      # description_preview_multiloc is the short teaser and stands in when the
      # layout has no text yet.
      def description
        text = localize(ContentBuilder::BuildableDescriptionService.new.description_multiloc(@project))
        text = localize(@project.description_preview_multiloc) if text.blank?
        plain_text(text)
      end

      def phase_period(phase)
        return 'no dates set' if phase.start_at.blank?

        "#{phase.start_at.to_date.iso8601} to #{phase.end_at ? phase.end_at.to_date.iso8601 : 'ongoing'}"
      end

      # The project has no dates of its own; its period is the span of its phases.
      def period_bounds
        starts = phases.filter_map(&:start_at)
        return [nil, nil] if starts.empty?
        return [starts.min.to_date.iso8601, nil] if phases.any? { |phase| phase.end_at.blank? }

        [starts.min.to_date.iso8601, phases.filter_map(&:end_at).max.to_date.iso8601]
      end

      def project_period
        start_at, end_at = period_bounds
        return 'no dates set' if start_at.nil?

        "#{start_at} to #{end_at || 'ongoing'}"
      end

      def phase_lines
        phases.map do |phase|
          marker = phase.id == @phase&.id ? ' <- the phase this report is about' : ''
          "- #{localize(phase.title_multiloc)} (#{phase.participation_method}), " \
            "#{phase_period(phase)}, #{phase_state(phase)}#{data_note(phase)}#{voting_note(phase)} — " \
            "phaseId: #{phase.id}#{marker}"
        end.join("\n")
      end

      # Stated rather than left to be worked out from the dates: a finished vote
      # described as upcoming is the error a wrong guess at today's date produces.
      def phase_state(phase)
        return 'no dates set' if phase.start_at.blank?
        return 'not started yet' if phase.start_at.to_date > @today
        return 'finished' if phase.end_at && phase.end_at.to_date < @today

        'running now'
      end

      def data_note(phase)
        return '' unless METHODS_WITHOUT_DATA.include?(phase.participation_method)

        ', its answers are held outside the platform and are not in the reporting data'
      end

      # The rules of a vote decide how its numbers read, and they are not in the data:
      # a report that works them out from the votes gets them wrong.
      def voting_note(phase)
        return '' unless phase.participation_method == 'voting'

        rules = {
          'budgeting' => "each voter spends a budget of up to #{phase.voting_max_total}",
          'multiple_voting' => "each voter has up to #{phase.voting_max_total || 'any number of'} votes" \
                               "#{", at most #{phase.voting_max_votes_per_idea} on one option" if phase.voting_max_votes_per_idea}",
          'single_voting' => "each voter picks options, one vote each#{", up to #{phase.voting_max_total}" if phase.voting_max_total}"
        }[phase.voting_method]

        rules ? ", #{rules}" : ''
      end

      def phase_description_lines
        phases.filter_map do |phase|
          text = plain_text(localize(phase.description_multiloc))
          next if text.blank?

          "- #{localize(phase.title_multiloc)}: #{text.truncate(MAX_PHASE_DESCRIPTION_CHARS)}"
        end.join("\n")
      end

      # Counted here because the two ways to get this wrong are both common: reporting
      # that nothing was answered without looking, and looking only at statuses.
      def official_feedback_lines
        inputs = @project.ideas.published.where(creation_phase_id: [nil, *proposal_phase_ids])
        total = inputs.count
        return '(the project has no ideas or proposals)' if total.zero?

        answered = inputs.where('official_feedbacks_count > 0').count
        statuses = inputs.joins(:idea_status).group('idea_statuses.title_multiloc').count
          .map { |title, count| "#{localize(title)}: #{count}" }

        <<~TEXT.strip
          #{answered} of #{total} ideas and proposals have a written official reply. Their texts are in reporting_official_feedbacks: read them before you describe how the organisation responded.
          Ideas and proposals by status: #{statuses.join(', ').presence || '(no statuses set)'}
        TEXT
      end

      def proposal_phase_ids
        phases.select { |phase| phase.participation_method == 'proposals' }.map(&:id)
      end

      def event_lines
        @project.events.first(MAX_EVENTS).map do |event|
          state = event.start_at.to_date > @today ? 'not held yet' : 'already held'
          "- #{localize(event.title_multiloc)}, #{event.start_at.to_date.iso8601}, #{state}, " \
            "#{event.attendees_count} registered on the platform"
        end.join("\n")
      end

      def plain_text(html)
        ActionController::Base.helpers.strip_tags(html.to_s).squish
      end

      # Survey questions per phase, only the types the widget knows how to chart.
      def survey_questions
        @survey_questions ||= phases.to_h do |phase|
          fields = phase.pmethod.supports_survey_form? ? chartable_fields(phase) : []
          [phase, fields]
        end
      end

      def chartable_fields(phase)
        form = phase.custom_form
        return [] if form.nil?

        form.custom_fields.where(input_type: CHARTABLE_QUESTION_TYPES).to_a
      end

      def survey_question_lines
        survey_questions.flat_map do |phase, fields|
          fields.map do |field|
            "- #{localize(field.title_multiloc)} (#{field.input_type}#{answer_note(field)}) — " \
              "questionId: #{field.id}, phaseId: #{phase.id}"
          end
        end.join("\n")
      end

      # What a wrong chart most often gets wrong about a question: how many options a
      # person could pick, and how long its scale is.
      def answer_note(field)
        case field.input_type
        when 'multiselect', 'multiselect_image' then ', a respondent can pick several options'
        when 'linear_scale', 'rating', 'sentiment_linear_scale', 'matrix_linear_scale'
          field.maximum ? ", scale 1 to #{field.maximum}" : ''
        else ''
        end
      end

      def demographic_fields
        @demographic_fields ||= CustomField
          .registration
          .enabled
          .where(input_type: CHARTABLE_FIELD_TYPES)
          .order(:ordering)
          .to_a
      end

      def demographic_field_lines
        demographic_fields.map do |field|
          "- #{localize(field.title_multiloc)} — customFieldId: #{field.id}"
        end.join("\n")
      end
    end
  end
end
