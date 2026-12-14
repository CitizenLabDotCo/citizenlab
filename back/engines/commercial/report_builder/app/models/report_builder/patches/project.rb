# frozen_string_literal: true

module ReportBuilder::Patches::Project
  def self.included(base)
    base.class_eval do
      has_many :reports, -> { order(:created_at, :id) }, class_name: 'ReportBuilder::Report', dependent: :destroy
    end
  end

  # The report shown where there is room for one: the first made, so a later
  # report does not take its place. Loads the whole list, which the serializer reads
  # next: `reports.first` would be a query of its own.
  def report
    reports.to_a.first
  end
end
