# frozen_string_literal: true

module AdminApi
  class CommunityMonitorController < AdminApiController
    # What the widget service needs to show one question of the monitor on another website.
    def widget_question
      monitor = CommunityMonitorService.new
      open = monitor.open_to_visitors?
      question = find_question(monitor.widget_questions) if open

      render json: {
        open: open,
        survey_path: open ? survey_path(monitor) : nil,
        question: question && WidgetQuestionSerializer.new(question).as_json
      }
    end

    private

    # The admin's choice, or the first question when it can no longer be shown: a widget
    # that keeps inviting residents is worth more than one that goes quiet.
    def find_question(questions)
      questions.find { |question| question.id == params[:question] } || questions.first
    end

    def survey_path(monitor)
      "/#{Frontend::UrlService.new.model_to_path(monitor.project)}/surveys/new/#{monitor.phase.id}"
    end
  end
end
