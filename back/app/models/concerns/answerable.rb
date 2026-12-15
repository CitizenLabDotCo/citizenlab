# frozen_string_literal: true

module Answerable
  extend ActiveSupport::Concern

  included do
    has_many :custom_field_answers, as: :answerable, dependent: :delete_all, autosave: true
  end

  def answer_for_key(key)
    custom_field_answers.detect { it.key == key && !it.marked_for_destruction? }
  end

  # The answer values by key, as answer_for_key returns them, for looking up many keys.
  def answer_values_by_key
    custom_field_answers.reject(&:marked_for_destruction?).uniq(&:key).to_h { [it.key, it.value] }
  end
end
