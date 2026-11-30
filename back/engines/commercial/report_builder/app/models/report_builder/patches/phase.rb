# frozen_string_literal: true

module ReportBuilder::Patches::Phase
  def self.included(base)
    base.class_eval do
      has_many :reports, -> { order(:created_at) }, class_name: 'ReportBuilder::Report', dependent: :destroy
    end
  end

  # The report shown where there is room for one: the one residents can see if
  # there is one, else the first made, so a later report does not take its place.
  def report
    reports.find(&:visible) || reports.first
  end
end
