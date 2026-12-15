# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # Questions to AI about the inputs a manager lists in the input manager,
      # asked in chats (see Chat). They are stored as questions of the analysis
      # that covers the phase, so the AI analysis screens show them too.
      class PhaseQuestionsController < ApplicationController
        include ListedInputs

        CITED_ID = /\h{8}-\h{4}-\h{4}-\h{4}-\h{12}/

        skip_after_action :verify_policy_scoped, only: %i[index show]
        before_action :set_phase

        # The questions of one of the manager's chats, or of a moved chat of
        # the phase, the oldest first.
        def index
          authorize @phase, policy_class: PhaseQuestionPolicy
          chat = readable_chats.find(params.require(:chat_id))
          questions = readable_questions.where(chat:).includes(:background_task, :insight, :attached_files).order(:created_at)

          render json: serialize(questions)
        end

        def show
          authorize @phase, policy_class: PhaseQuestionPolicy
          question = readable_questions.find(params[:id])

          render json: serialize(question)
        end

        # Without a `chat_id`, starts a chat. A question in a chat reads the
        # inputs of the chat's last question, unless `filters` are given: then
        # it reads the listed inputs (see ListedInputs). Either way at most the
        # CitedQuestionService::MAX_INPUTS most recent ones. The question keeps
        # the filters, also when it follows the chat's last question.
        #
        # `file_ids` sends files the manager uploaded (see
        # PhaseQuestionFilesController) with the question, which can then be
        # left empty.
        def create
          authorize @phase, policy_class: PhaseQuestionPolicy
          return if !files_found?

          text = params[:question].to_s.strip
          return render_error(:no_question) if text.empty? && @files.empty?

          chat = params[:chat_id] && chat_to_ask_in(params[:chat_id])
          input_ids = scoped_input_ids(chat)
          filters = scoped_filters(chat)
          return render_error(:no_inputs) if input_ids.empty?
          return render_error(:too_many_inputs) if !fits?(chat, input_ids)
          return render_error(:files_too_large) if !fits?(chat, input_ids, files: @files)

          analysis = MainAnalysisFinder.new(@phase).find_or_create(current_user)
          return render_error(:no_analysis) if !analysis

          question = ActiveRecord::Base.transaction do
            chat ||= Chat.create!(phase: @phase, user: current_user, name: Chat.name_for(text.presence || @files.map(&:name).join(', ')))
            chat.touch
            create_question(analysis, chat, input_ids.first(CitedQuestionService::MAX_INPUTS), filters, text, @files)
          end
          SideFxQuestionService.new.after_create(question, current_user)
          CitedQuestionJob.perform_later(question, @phase, current_user.locale)

          render json: serialize(question, meta: { listed_count: input_ids.size }), status: :created
        end

        # What a question would read, taking the same parameters as `create`,
        # so the input manager can say why it can't ask before the manager
        # writes a question: when no inputs are listed, or when they don't fit
        # the LLM, alone (`fits`) or with the files (`files_fit`).
        def pre_check
          authorize @phase, policy_class: PhaseQuestionPolicy
          return if !files_found?

          chat = params[:chat_id] && chat_to_ask_in(params[:chat_id])
          input_ids = scoped_input_ids(chat)
          fits = input_ids.empty? || fits?(chat, input_ids)

          render json: {
            data: {
              type: 'phase_question_pre_check',
              attributes: {
                inputs_count: [input_ids.size, CitedQuestionService::MAX_INPUTS].min,
                listed_count: input_ids.size,
                fits:,
                files_fit: !fits || @files.empty? || fits?(chat, input_ids, files: @files)
              }
            }
          }
        end

        # Answers the question again, in the manager's own chat. It reads the
        # same inputs and files, unless `update_inputs` is true: then it reads
        # the inputs its filters list now, so new inputs count too. The new
        # answer starts without feedback.
        def regenerate
          authorize @phase, policy_class: PhaseQuestionPolicy
          question = readable_questions.where(chat: readable_chats).find(params[:id])
          authorize question.chat, :ask?
          return render_error(:previous_task_not_yet_finished) if !question.background_task.finished?

          if params[:update_inputs].to_s == 'true' && question.listed_filters
            input_ids = listed_input_ids(@phase.project, question.listed_filters)
            return render_error(:no_inputs) if input_ids.empty?
            return render_error(:too_many_inputs) if !fits?(question.chat, input_ids, question.question)
            return render_error(:files_too_large) if !fits?(question.chat, input_ids, question.question, files: question.attached_files)

            question.insight.update!(inputs_ids: input_ids.first(CitedQuestionService::MAX_INPUTS))
          end

          question.update!(
            background_task: QAndATask.new(analysis: question.analysis),
            answer: nil,
            looked_for: nil,
            matched_count: nil,
            follow_ups: [],
            quotes: {},
            feedback: nil
          )
          SideFxQuestionService.new.after_regenerate(question, current_user)
          CitedQuestionJob.perform_later(question, @phase, current_user.locale)

          render json: serialize(question)
        end

        # Takes a manager's thumbs up or down on the answer, or `null` to undo it.
        def update
          authorize @phase, policy_class: PhaseQuestionPolicy
          question = readable_questions.find(params[:id])
          authorize question.chat, :feedback? if question.chat

          if question.update(feedback: params.require(:question).permit(:feedback)[:feedback])
            render json: serialize(question)
          else
            render json: { errors: question.errors.details }, status: :unprocessable_entity
          end
        end

        private

        def set_phase
          @phase = Phase.find(params[:phase_id])
        end

        def chats
          Chat.where(phase: @phase, user: current_user)
        end

        def readable_chats
          chats.or(Chat.where(phase: @phase).moved)
        end

        # Refuses a moved chat: nobody continues it.
        def chat_to_ask_in(id)
          readable_chats.find(id).tap { |chat| authorize chat, :ask? }
        end

        def scoped_input_ids(chat)
          return chat.questions.last&.inputs_ids || [] if chat && params[:filters].blank?

          listed_input_ids(@phase.project)
        end

        def scoped_filters(chat)
          return chat.questions.last&.listed_filters if chat && params[:filters].blank?

          listed_filters
        end

        def fits?(chat, input_ids, question_text = params[:question].to_s, files: [])
          question = Question.new(
            chat:,
            question: question_text,
            insight: Insight.new(inputs_ids: input_ids.first(CitedQuestionService::MAX_INPUTS))
          )
          CitedQuestionService.new(question, phase: @phase, locale: current_user.locale, files:).fits?
        end

        # Sets the files in `file_ids`, which the manager uploaded and has not
        # sent yet. Renders the error when there are too many or one is not found.
        def files_found?
          file_ids = Array(params[:file_ids]).uniq
          if file_ids.size > QuestionFileCheck::MAX_FILES
            render_error(:too_many_files)
            return false
          end

          @files = Files::File.ai_question.where(id: file_ids, uploader: current_user)
            .where.missing(:files_projects, :attachments).to_a
          return true if @files.size == file_ids.size

          render_error(:file_not_found)
          false
        end

        def questions_scope
          analysis = MainAnalysisFinder.new(@phase).find
          Question.joins(:insight).where(insight: { analysis: analysis || Analysis.none })
        end

        # A moved question can belong to another analysis than the phase's main
        # one, such as one of a survey question.
        def readable_questions
          questions_scope.or(Question.joins(:insight).where(chat: Chat.where(phase: @phase).moved))
        end

        def create_question(analysis, chat, input_ids, listed_filters, text, files)
          Question.create!(
            background_task: QAndATask.new(analysis:),
            chat:,
            question: text,
            attached_files: files,
            q_and_a_method: CitedQuestionService::Q_AND_A_METHOD,
            listed_filters:,
            insight_attributes: {
              analysis:,
              # The list's filters have no counterpart in the analysis filters,
              # so the question keeps the inputs it read instead.
              filters: {},
              inputs_ids: input_ids,
              custom_field_ids: {
                main_custom_field_id: analysis.main_custom_field_id,
                additional_custom_field_ids: analysis.additional_custom_field_ids
              }
            }
          )
        end

        def render_error(error)
          render json: { errors: { base: [{ error: }] } }, status: :unprocessable_entity
        end

        def serialize(questions, meta: nil)
          answered = Array.wrap(questions).select(&:answer)
          PhaseQuestionSerializer.new(
            questions,
            params: jsonapi_serializer_params(
              new_inputs_counts: new_inputs_counts(answered),
              deleted_input_ids: deleted_input_ids(answered)
            ),
            meta:
          ).serializable_hash
        end

        # Per question, how many inputs its filters list now that came in after
        # it was asked and that its answer did not read. Ticked rows are listed
        # by id, so no input comes in there.
        def new_inputs_counts(questions)
          listed_ids = Hash.new { |ids, filters| ids[filters] = listed_input_ids(@phase.project, filters) }

          questions.select(&:listed_filters).to_h do |question|
            unread_ids = listed_ids[question.listed_filters] - question.inputs_ids
            [question.id, Idea.where(id: unread_ids).where(created_at: question.created_at..).count]
          end
        end

        # Per question, the inputs its answer cites that were deleted since.
        def deleted_input_ids(questions)
          cited_ids = questions.to_h do |question|
            [question.id, question.answer.to_s.scan(CITED_ID).uniq & (question.inputs_ids || [])]
          end
          existing_ids = Idea.where(id: cited_ids.values.flatten).pluck(:id)
          cited_ids.transform_values { |ids| ids - existing_ids }
        end
      end
    end
  end
end
