# frozen_string_literal: true

module ReportBuilder
  class SideFxReportService < ::BaseSideFxService
    def before_create(report, user)
      layout_side_fx_service.before_create(report.layout, user)
    end

    def after_create(report, user)
      super
      layout_side_fx_service.after_create(report.layout, user)
      ReportPublisher.new(report, user).publish
    end

    def before_update(report, user)
      layout_side_fx_service.before_update(report.layout, user) if report.layout.changed?
    end

    def after_update(report, user)
      super
      layout_side_fx_service.after_update(report.layout, user) if report.layout.previous_changes.present?
      record_edit(report, user, 'content') if report.layout.previous_changes.key?('craftjs_json')
      record_edit(report, user, 'details') if report.previous_changes.except('updated_at').present?
    end

    # The LLM finished writing the report. Distinct from a plain update: it is what
    # tells the admin who walked away that their report is ready.
    def after_generate(report, user)
      LogActivityJob.perform_later(report, 'generated', user, Time.now.to_i)
      Edit.record(report, user: user, source: 'ai', kind: 'generation')
    end

    # The LLM changed the report in a chat turn that this user asked for.
    def after_revise(report, user)
      Edit.record(report, user: user, source: 'ai', kind: 'content')
    end

    # The user replaced the stored answers of the report's queries with today's.
    def after_refresh_data(report, user)
      record_edit(report, user, 'data_refresh')
    end

    def before_destroy(report, user)
      layout_side_fx_service.before_destroy(report.layout, user)
    end

    def after_destroy(frozen_report, user)
      super
      layout_side_fx_service.after_destroy(frozen_report.layout, user)
    end

    private

    def resource_name
      :report
    end

    def record_edit(report, user, kind)
      Edit.record(report, user: user, source: 'human', kind: kind)
    end

    def layout_side_fx_service
      @layout_side_fx_service ||= ContentBuilder::SideFxLayoutService.new
    end
  end
end
