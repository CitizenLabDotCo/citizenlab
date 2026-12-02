# frozen_string_literal: true

# A manager's decision on a review item. Approving turns it into inputs with
# the item's channel: one survey response with the matched answers, or one
# input per chosen contribution. Either decision wipes the message and what AI
# read from it: the inputs hold what was kept, and the item keeps only its
# metadata.
#
# Like responses a manager types in, the inputs have no author and log no
# activity: no notification, campaign or webhook fires.
class InputReviewDecisionService
  def initialize(item)
    @item = item
    @phase = item.phase
  end

  # `answers` maps answer keys to values, as corrected by the manager.
  # `contribution_indexes` picks contributions from the AI result.
  def approve!(answers: nil, contribution_indexes: nil, locale: I18n.locale)
    raise ApiError.new(:not_pending, value: @item.status) if !@item.pending?

    InputReviewItem.transaction do
      inputs = if @item.matches_answers?
        [survey_response(answers.to_h)]
      else
        chosen_contributions(contribution_indexes).map { |contribution| input_for(contribution, locale) }
      end
      @item.update!(status: 'approved', input_ids: inputs.map(&:id), raw_text: nil, ai_result: {}, reviewed_at: Time.current)
      inputs
    end
  end

  def reject!(reason:, note: nil)
    raise ApiError.new(:not_pending, value: @item.status) if !@item.pending?

    @item.assign_attributes(
      status: 'rejected',
      reject_reason: reason,
      reject_note: note.presence,
      raw_text: nil,
      ai_result: {},
      reviewed_at: Time.current
    )
    raise ApiError.from_record(@item) if !@item.save
  end

  private

  def survey_response(answers)
    raise ApiError.new(:blank, field: :answers) if answers.compact_blank.empty?

    response_service.save!(response_service.build(channel: @item.channel), answers)
  end

  def chosen_contributions(indexes)
    contributions = @item.ai_result['contributions'] || []
    chosen = Array.wrap(indexes).map(&:to_i).uniq.filter_map do |index|
      contributions[index] if index >= 0
    end
    raise ApiError.new(:blank, field: :contribution_indexes) if chosen.empty?

    chosen
  end

  def input_for(contribution, locale)
    if @phase.pmethod.supports_survey_form?
      survey_response(open_question.key => contribution['text'])
    else
      idea_for(contribution, locale)
    end
  end

  # A contribution from a group chat answers the survey's first open question,
  # since it does not answer the others.
  def open_question
    fields = ManagerAnswerFields.new(@phase.pmethod.custom_form).fields
    question = fields.find { |field| field.input_type == 'multiline_text' } ||
               fields.find { |field| field.input_type == 'text' }
    raise ApiError.new(:no_open_question, field: :contribution_indexes) if question.nil?

    question
  end

  # Published straight away, since a manager reviewed it, unless the phase
  # screens every input before it is published.
  def idea_for(contribution, locale)
    idea = Idea.new(
      project: @phase.project,
      phases: [@phase],
      channel: @item.channel,
      publication_status: @phase.prescreening_all? ? 'submitted' : 'published',
      title_multiloc: { locale.to_s => contribution['title'] },
      body_multiloc: { locale.to_s => "<p>#{ERB::Util.html_escape(contribution['text'])}</p>" }
    )
    raise ApiError.from_record(idea) if !idea.save

    idea
  end

  def response_service
    @response_service ||= ManualSurveyResponseService.new(@phase)
  end
end
