# frozen_string_literal: true

module AdminApi
  class CommunityMonitorController < AdminApiController
    # What the widget service needs to show one question of the monitor on another website.
    def widget_question
      monitor = CommunityMonitorService.new
      question = find_question(monitor.widget_questions) if monitor.open_to_visitors?

      render json: {
        survey_path: monitor.phase && survey_path(monitor),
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
