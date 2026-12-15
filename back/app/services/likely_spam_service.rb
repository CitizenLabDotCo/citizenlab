# frozen_string_literal: true

# Checks inputs for likely spam (see LikelySpam::Signals) and stores the result
# as an IdeaSpamCheck. Inputs are only compared with inputs in the same phase.
# Only online inputs are checked: the others were added by managers.
class LikelySpamService
  # The time an input came in, in SQL and in Ruby.
  SENT_AT = 'COALESCE(ideas.submitted_at, ideas.published_at, ideas.created_at)'

  def self.sent_at(idea)
    idea.submitted_at || idea.published_at || idea.created_at
  end

  # Checks one new input. When it makes a burst, the earlier inputs of the
  # burst are flagged too.
  def check!(idea)
    return if !checked_inputs.exists?(id: idea.id)

    content = LikelySpam::Content.new(idea)
    burst_ids = burst_peers(idea, content).pluck(:id)
    burst = LikelySpam::Signals.burst?(burst_ids.size + 1)
    reasons = LikelySpam::Signals.reasons(content.text, duplicate: duplicate?(idea, content.text_digest), burst:)

    save_checks([check_row(idea, content, reasons)])
    flag_burst(burst_ids) if burst
  end

  # Checks every input of the phase again, in one pass over its inputs.
  # Returns how many inputs of the phase are likely spam.
  def scan!(phase)
    inputs = checked_inputs.in_phase(phase)
    entries = inputs.includes(custom_field_answers: :custom_field).map { |idea| [idea, LikelySpam::Content.new(idea)] }

    first_by_text = first_inputs_by_text(entries)
    times_by_burst_key = entries.select { |_idea, content| content.burst_key }
      .group_by { |_idea, content| content.burst_key }
      .transform_values { |group| group.map { |idea, _content| self.class.sent_at(idea) }.sort }

    rows = entries.map do |idea, content|
      times = times_by_burst_key[content.burst_key]
      burst = times.present? && burst_in_times?(times, self.class.sent_at(idea))
      duplicate = content.text_digest && first_by_text[content.text_digest] != idea
      check_row(idea, content, LikelySpam::Signals.reasons(content.text, duplicate:, burst:))
    end
    save_checks(rows)

    IdeaSpamCheck.likely_spam.where(idea_id: inputs.select(:id)).count
  end

  private

  def checked_inputs
    Idea.submitted_or_published.where(channel: 'online')
  end

  def peers(idea)
    checked_inputs
      .where(id: IdeasPhase.where(phase_id: idea.phase_ids).select(:idea_id))
      .where.not(id: idea.id)
  end

  def duplicate?(idea, text_digest)
    return false if !text_digest

    sent_at = self.class.sent_at(idea)
    peers(idea)
      .joins(:spam_check)
      .where(idea_spam_checks: { text_digest: })
      .exists?(["#{SENT_AT} < :sent_at OR (#{SENT_AT} = :sent_at AND ideas.id < :id)", { sent_at:, id: idea.id }])
  end

  def burst_peers(idea, content)
    return Idea.none if !content.burst_key

    sent_at = self.class.sent_at(idea)
    window = LikelySpam::Signals::BURST_WINDOW
    same_content = content.text_digest ? { text_digest: content.text_digest } : { answers_digest: nil }

    peers(idea)
      .joins(:spam_check)
      .where(idea_spam_checks: same_content)
      .where("#{SENT_AT} BETWEEN ? AND ?", sent_at - window, sent_at + window)
  end

  def flag_burst(idea_ids)
    IdeaSpamCheck.where(idea_id: idea_ids)
      .where.not("'burst' = ANY(reasons)")
      .update_all("reasons = array_append(reasons, 'burst')")
  end

  # The earliest input with each text, which is not a duplicate itself.
  def first_inputs_by_text(entries)
    entries.select { |_idea, content| content.text_digest }
      .group_by { |_idea, content| content.text_digest }
      .transform_values { |group| group.map(&:first).min_by { [self.class.sent_at(it), it.id] } }
  end

  # `sorted_times` holds the time of every input with the same burst key, this one included.
  def burst_in_times?(sorted_times, time)
    window = LikelySpam::Signals::BURST_WINDOW
    from = sorted_times.bsearch_index { it >= time - window }
    to = sorted_times.bsearch_index { it > time + window } || sorted_times.size
    LikelySpam::Signals.burst?(to - from)
  end

  def check_row(idea, content, reasons)
    {
      idea_id: idea.id,
      text_digest: content.text_digest,
      answers_digest: content.answers_digest,
      reasons: reasons
    }
  end

  # Upserts keep the reasons a manager dismissed.
  def save_checks(rows)
    return if rows.empty?

    IdeaSpamCheck.upsert_all(rows, unique_by: :idea_id, update_only: %i[text_digest answers_digest reasons])
  end
end
