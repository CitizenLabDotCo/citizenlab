# frozen_string_literal: true

# A manager's decisions on a review item. Each proposal AI made from the
# message is added as an input with the item's channel, as the manager edited
# it, or discarded. Once every proposal is decided, or the manager rejects the
# whole item, the message and what AI read from it are wiped: the inputs hold
# what was kept, and the item keeps only its metadata.
#
# Like responses a manager types in, the inputs are anonymous, have no author
# and log no activity: no notification, campaign or webhook fires. The
# manager who added them is kept as `typed_in_by`, shown only to managers.
class InputReviewDecisionService
  def initialize(item, manager)
    @item = item
    @phase = item.phase
    @manager = manager
  end

  # `decisions` is a list of hashes, one per proposal:
  #   { index:, decision: 'add' | 'discard', title:, text:, answers: }
  # `title` and `text` edit a contribution, `answers` the matched answers.
  # Either all decisions apply, or none.
  def decide!(decisions, locale: I18n.locale)
    raise ApiError.new(:blank, field: :decisions) if decisions.blank?

    InputReviewItem.transaction do
      @item.lock!
      raise ApiError.new(:not_pending, value: @item.status) if !@item.pending?

      inputs = decisions.filter_map { |decision| apply(decision, locale) }
      finish(@item.input_ids.any? ? 'approved' : 'rejected') if @item.all_decided?
      @item.save!
      inputs
    end
  end

  # Rejects the whole message, for one AI found nothing in, before any of its
  # proposals was added.
  def reject!(reason: nil, note: nil)
    InputReviewItem.transaction do
      @item.lock!
      raise ApiError.new(:not_pending, value: @item.status) if !@item.pending?
      raise ApiError.new(:has_inputs, value: @item.input_ids.size) if @item.input_ids.any?

      @item.assign_attributes(reject_reason: reason.presence, reject_note: note.presence)
      finish('rejected')
      raise ApiError.from_record(@item) if !@item.save
    end
  end

  private

  def apply(decision, locale)
    index = proposal_index(decision[:index])

    case decision[:decision]
    when 'discard'
      record(index, 'discarded')
      nil
    when 'add'
      input = input_for(index, decision, locale)
      record(index, 'added', input.id)
      input
    else
      raise ApiError.new(:inclusion, field: :decision, value: decision[:decision])
    end
  end

  def proposal_index(value)
    index = Integer(value.to_s, exception: false)
    raise ApiError.new(:invalid, field: :index, value:) if index.nil? || !index.between?(0, @item.proposal_count - 1)
    raise ApiError.new(:taken, field: :index, value: index) if @item.decided?(index)

    index
  end

  def record(index, decision, input_id = nil)
    @item.decisions = @item.decisions.merge(index.to_s => { 'decision' => decision, 'input_id' => input_id }.compact)
    @item.input_ids += [input_id] if input_id
  end

  def finish(status)
    @item.assign_attributes(status:, raw_text: nil, ai_result: {}, reviewed_at: Time.current)
  end

  def input_for(index, decision, locale)
    return survey_response(decision[:answers].to_h) if @item.matches_answers?

    contribution = @item.ai_result['contributions'][index]
    text = decision.fetch(:text, contribution['text']).to_s.strip
    raise ApiError.new(:blank, field: :text) if text.empty?

    if @phase.pmethod.supports_survey_form?
      survey_response(open_question.key => text)
    else
      title = decision.fetch(:title, contribution['title']).to_s.squish
      raise ApiError.new(:blank, field: :title) if title.empty?

      idea_for(title, text, locale)
    end
  end

  def survey_response(answers)
    raise ApiError.new(:blank, field: :answers) if answers.compact_blank.empty?

    response_service.save!(response_service.build(channel: @item.channel, typed_in_by: @manager), answers)
  end

  # A contribution answers the survey's first open question, since it does
  # not answer the others.
  def open_question
    fields = ManagerAnswerFields.new(@phase.pmethod.custom_form).fields
    question = fields.find { |field| field.input_type == 'multiline_text' } ||
               fields.find { |field| field.input_type == 'text' }
    raise ApiError.new(:no_open_question, field: :decisions) if question.nil?

    question
  end

  # Published straight away, since a manager reviewed it, unless the phase
  # screens every input before it is published. Posted as anonymous, like a
  # survey response a manager types in.
  def idea_for(title, text, locale)
    idea = Idea.new(
      project: @phase.project,
      phases: [@phase],
      channel: @item.channel,
      typed_in_by: @manager,
      anonymous: true,
      publication_status: @phase.prescreening_all? ? 'submitted' : 'published',
      title_multiloc: { locale.to_s => title },
      body_multiloc: { locale.to_s => "<p>#{ERB::Util.html_escape(text)}</p>" }
    )
    raise ApiError.from_record(idea) if !idea.save

    idea
  end

  def response_service
    @response_service ||= ManualSurveyResponseService.new(@phase)
  end
end
