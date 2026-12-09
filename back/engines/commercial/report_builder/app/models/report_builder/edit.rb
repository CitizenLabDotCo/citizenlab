# frozen_string_literal: true

# == Schema Information
#
# Table name: report_builder_edits
#
#  id         :uuid             not null, primary key
#  report_id  :uuid             not null
#  user_id    :uuid
#  source     :string           not null
#  kind       :string           not null
#  created_at :datetime         not null
#  updated_at :datetime         not null
#
# Indexes
#
#  index_report_builder_edits_on_report_id  (report_id)
#  index_report_builder_edits_on_user_id    (user_id)
#
# Foreign Keys
#
#  fk_rails_...  (report_id => report_builder_reports.id)
#  fk_rails_...  (user_id => users.id)
#
module ReportBuilder
  # One entry of a report's version history. An entry stands for every change of one
  # kind that one person made, or had the AI make, without a long pause: it starts at
  # created_at and its last change is at updated_at.
  class Edit < ::ApplicationRecord
    # Who changed the report. For 'ai', user is the person who asked for the change.
    SOURCES = %w[human ai].freeze
    # 'content' is the report's layout, 'details' its name and other settings,
    # 'generation' the AI writing the whole report, and 'data_refresh' the stored
    # answers of the report's queries being replaced with today's.
    KINDS = %w[content details generation data_refresh].freeze

    # A change this soon after the report's latest entry joins it, when it is by the
    # same person and of the same source and kind. Saving every few minutes would
    # otherwise fill the history with near-identical entries.
    BATCH_WINDOW = 10.minutes

    belongs_to :report
    belongs_to :user, optional: true

    validates :source, inclusion: { in: SOURCES }
    validates :kind, inclusion: { in: KINDS }

    # The id settles the order of entries changed at the same moment, so that pages
    # do not repeat or skip one.
    scope :latest_first, -> { order(updated_at: :desc, id: :desc) }

    # Never raises: the change itself is already saved, and a missing history entry
    # is no reason to fail a save or a paid AI run.
    def self.record(report, user:, source:, kind:)
      latest = report.edits.latest_first.first
      if latest&.continued_by?(user, source, kind)
        latest.touch
      else
        create!(report: report, user: user, source: source, kind: kind)
      end
    rescue StandardError => e
      ErrorReporter.report(e, extra: { report_id: report.id })
    end

    def continued_by?(other_user, other_source, other_kind)
      user_id == other_user&.id && source == other_source && kind == other_kind &&
        updated_at > BATCH_WINDOW.ago
    end
  end
end
