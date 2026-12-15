# frozen_string_literal: true

module Analysis
  # Shows the questions and summaries of the AI analysis screens in Ask AI:
  # each answered one becomes a moved chat (see Chat) of the phase it was made
  # for. Nothing is copied: the chat points to the insight, and a question gets
  # the chat as its `chat_id`. Questions asked in Ask AI are in a chat already.
  #
  # Running it again moves only what was not moved yet, and two runs at once
  # cannot move an insight twice (unique `moved_from_insight_id`).
  class MoveInsightsToChatsService
    def self.for_phase(phase)
      analyses = Analysis.where(phase:)
      if phase.participation_method.in?(MainAnalysisFinder::PROJECT_SCOPED_METHODS)
        analyses = analyses.or(Analysis.where(project_id: phase.project_id))
      end

      new(analyses)
    end

    def initialize(analyses = Analysis.all)
      @analyses = analyses
    end

    # The insights not moved yet that have an answer or a summary to show.
    def movable
      not_moved.merge(answered)
    end

    # The insights not moved yet that have no answer or summary (yet), so they
    # are left out.
    def unanswered
      asked_in_chats = Insight.where(insightable_type: 'Analysis::Question', insightable_id: Question.where.not(chat_id: nil).or(Question.where(q_and_a_method: 'cited_llm')).select(:id))
      not_moved.where.not(id: answered.select(:id)).where.not(id: asked_in_chats.select(:id))
    end

    # Moves the movable insights, one transaction per analysis, and yields each
    # insight with its phase. With `execute: false`, writes nothing. Returns
    # the counts of moved questions and summaries and the ids of the insights
    # left out because no phase fits them.
    def move!(execute: true)
      result = { questions: 0, summaries: 0, no_phase: [] }

      movable.includes(:insightable, analysis: [:phase, { project: :phases }]).group_by(&:analysis).each do |analysis, insights|
        ActiveRecord::Base.transaction do
          insights.each do |insight|
            phase = phase_for(analysis, insight)
            if !phase
              result[:no_phase] << insight.id
              next
            end
            next if execute && !move(insight, phase)

            result[insight.insightable_type == 'Analysis::Summary' ? :summaries : :questions] += 1
            yield insight, phase if block_given?
          end
        end
      end

      result
    end

    private

    def not_moved
      Insight.where(analysis: @analyses).where.not(id: Chat.moved.select(:moved_from_insight_id))
    end

    def answered
      # Ask AI's own questions (`cited_llm`) were never on those screens.
      # Only finished answers: a running job writes its text bit by bit. A
      # question of only spaces would give the chat no name.
      questions = Question.where(chat_id: nil).where.not(q_and_a_method: 'cited_llm')
        .joins(:background_task).where(background_task: { state: 'succeeded' })
        .where("analysis_questions.answer ~ '\\S'").where("analysis_questions.question ~ '\\S'")
      summaries = Summary.joins(:background_task).where(background_task: { state: 'succeeded' })
        .where("analysis_summaries.summary ~ '\\S'")

      Insight.where(insightable_type: 'Analysis::Question', insightable_id: questions.select(:id))
        .or(Insight.where(insightable_type: 'Analysis::Summary', insightable_id: summaries.select(:id)))
    end

    # False when another run moved the insight first.
    def move(insight, phase)
      ActiveRecord::Base.transaction(requires_new: true) do
        question = insight.insightable if insight.insightable_type == 'Analysis::Question'
        chat = Chat.create!(
          phase:,
          moved_from_insight: insight,
          name: question ? Chat.name_for(question.question) : Chat::SUMMARY_NAME,
          created_at: insight.created_at,
          updated_at: insight.created_at
        )
        question&.update_column(:chat_id, chat.id)
      end
      true
    rescue ActiveRecord::RecordNotUnique
      false
    end

    # A phase's own analysis, as for a survey, is about that phase. A project's
    # analysis is about its ideation and voting phases: the insight goes to the
    # one that ran when it was made, else the last one that had started, else
    # the first.
    def phase_for(analysis, insight)
      return analysis.phase if analysis.phase_id

      phases = analysis.project.phases
        .select { |phase| phase.participation_method.in?(MainAnalysisFinder::PROJECT_SCOPED_METHODS) }
        .sort_by(&:start_at)
      date = insight.created_at.to_date

      phases.find { |phase| phase.start_at <= date && (phase.end_at.nil? || phase.end_at >= date) } ||
        phases.reverse.find { |phase| phase.start_at <= date } ||
        phases.first
    end
  end
end
