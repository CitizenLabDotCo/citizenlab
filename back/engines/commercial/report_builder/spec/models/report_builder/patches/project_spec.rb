# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Patches::Project do
  let(:project) { create(:project) }

  it 'has its reports, oldest first, and takes them with it when it is deleted' do
    newer = create(:report, project: project, created_at: 1.day.ago)
    older = create(:report, project: project, created_at: 2.days.ago)

    expect(project.reports).to eq [older, newer]
    expect { project.destroy! }.to change(ReportBuilder::Report, :count).by(-2)
  end

  describe '#report' do
    it 'is nil without a report' do
      expect(project.report).to be_nil
    end

    it 'is the first report made' do
      create(:report, project: project, created_at: 1.day.ago)
      first = create(:report, project: project, created_at: 2.days.ago)

      expect(project.report).to eq first
    end

    it 'costs one query together with the list' do
      create_list(:report, 2, project: project)
      project.reload

      expect { [project.report, project.report_ids] }.not_to exceed_query_limit(1)
    end
  end
end
