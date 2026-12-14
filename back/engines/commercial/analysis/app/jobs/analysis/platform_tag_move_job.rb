# frozen_string_literal: true

module Analysis
  # Moves the AI analysis tags of every project onto internal project tags, for
  # a platform that just got the redesigned back office: it has no AI analysis
  # screen, so the tags would otherwise be out of reach. Safe to run again.
  class PlatformTagMoveJob < ApplicationJob
    # Nobody waits for it.
    self.priority = 90

    def run
      mover = ProjectTagMover.new(dry_run: false)

      ProjectTagMover.projects.find_each do |project|
        report = mover.move_project!(project)
        Rails.logger.info(message: 'Moved analysis tags to project tags', **report)
      end
    end
  end
end
