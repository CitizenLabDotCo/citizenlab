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
  # A version history entry: a batch of changes, from created_at to updated_at.
  class Edit < ::ApplicationRecord
    # For 'ai', user is the person who asked.
    SOURCES = %w[human ai].freeze
    # content: the layout. details: name and settings.
    KINDS = %w[content details generation data_refresh].freeze

    BATCH_WINDOW = 10.minutes

    belongs_to :report
    belongs_to :user, optional: true

    validates :source, inclusion: { in: SOURCES }
    validates :kind, inclusion: { in: KINDS }

    # id breaks ties, so pagination is stable.
    scope :latest_first, -> { order(updated_at: :desc, id: :desc) }

    # Never raises: a missing entry must not fail a save or an AI run.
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
