# frozen_string_literal: true

# Managers checking a phase's inputs for likely spam, and marking inputs as not spam.
class WebApi::V1::SpamChecksController < ApplicationController
  def scan
    phase = Phase.find(params[:phase_id])
    authorize phase, :scan_spam?

    count = LikelySpamService.new.scan!(phase)
    render json: raw_json({ likely_spam_count: count }, type: 'spam_scan')
  end

  # All or nothing: when one input can't be found or managed, none are changed.
  def dismiss
    ids = Array(params.require(:ids)).uniq
    inputs = Idea.where(id: ids).to_a
    raise ActiveRecord::RecordNotFound if inputs.size < ids.size

    inputs.each { |input| authorize input, :dismiss_spam? }
    IdeaSpamCheck.where(idea: inputs).dismiss_all

    head :no_content
  end
end
