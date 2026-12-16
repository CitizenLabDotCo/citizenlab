# frozen_string_literal: true

module AdminApi
  # A question as a widget on another website shows it. The attributes are listed one by one,
  # so that nothing else about the question leaves the platform.
  class WidgetQuestionSerializer < ActiveModel::Serializer
    attributes :id, :title_multiloc, :answers

    # `value` is what the survey link carries as the chosen answer.
    def answers
      (1..object.maximum).map do |value|
        { value: value, label_multiloc: object.nth_linear_scale_multiloc(value) }
      end
    end
  end
end
