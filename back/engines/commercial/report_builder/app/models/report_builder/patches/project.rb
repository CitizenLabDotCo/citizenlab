# frozen_string_literal: true

module ReportBuilder::Patches::Project
  def self.included(base)
    base.class_eval do
      has_many :reports, -> { order(:created_at) }, class_name: 'ReportBuilder::Report', dependent: :destroy
    end
  end

  # The report shown where there is room for one: the first made, so a later
  # report does not take its place.
  def report
    reports.first
  end
end
