# frozen_string_literal: true

module Analysis
  # Moves the tags of one large analysis in the background, for the rake task
  # that moves analysis tags to project tags. The report goes to the log.
  class ProjectTagMoveJob < ApplicationJob
    # Nobody waits for it.
    self.priority = 90

    def run(analysis)
      report = ProjectTagMover.new(dry_run: false).move_analysis!(analysis)
      Rails.logger.info(message: 'Moved analysis tags to project tags', analysis_id: analysis.id, **report)
    end
  end
end
