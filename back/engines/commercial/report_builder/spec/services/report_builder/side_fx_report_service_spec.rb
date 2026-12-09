# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::SideFxReportService do
  subject(:service) { described_class.new }

  # We do not retest logic from `BaseSideFxService`, instead we just check that
  # `ReportBuilder::SideFxReportService` inherits it.
  specify { expect(described_class).to be < BaseSideFxService }

  let_it_be(:user) { create(:user) }
  let_it_be(:report, reload: true) { create(:report) }

  shared_examples 'runs_layout_side_effects' do |hook_name|
    it "runs #{hook_name} layout side effects" do
      expect_any_instance_of(ContentBuilder::SideFxLayoutService)
        .to receive(hook_name).with(report.layout, user)

      service.send(hook_name, report, user)
    end
  end

  describe 'before_create' do
    include_examples('runs_layout_side_effects', :before_create)
  end

  describe 'after_create' do
    include_examples('runs_layout_side_effects', :after_create)
  end

  describe 'before_update' do
    before do
      report.layout.craftjs_json = { ROOT: {} }
    end

    include_examples('runs_layout_side_effects', :before_update)
  end

  describe 'after_update' do
    before do
      report.layout.update!(craftjs_json: { ROOT: {} })
    end

    include_examples('runs_layout_side_effects', :after_update)

    it 'adds a content entry to the version history' do
      expect { service.after_update(report, user) }.to change { report.edits.count }.by(1)
      expect(report.edits.first).to have_attributes(user: user, source: 'human', kind: 'content')
    end
  end

  describe 'after_update of the report itself' do
    it 'adds a details entry to the version history' do
      report.update!(name: 'Another name')

      expect { service.after_update(report, user) }.to change { report.edits.count }.by(1)
      expect(report.edits.first).to have_attributes(user: user, source: 'human', kind: 'details')
    end

    it 'adds nothing when the save changed nothing' do
      report.save!

      expect { service.after_update(report, user) }.not_to change { report.edits.count }
    end
  end

  describe 'before_destroy' do
    include_examples('runs_layout_side_effects', :before_destroy)
  end

  describe 'after_destroy' do
    include_examples('runs_layout_side_effects', :after_destroy)
  end

  describe '#after_generate' do
    it "logs a 'generated' activity, which is what the ready notification hangs off" do
      expect { service.after_generate(report, user) }
        .to have_enqueued_job(LogActivityJob)
        .with(report, 'generated', user, anything)
    end

    it 'adds an AI entry to the version history, under the user who started it' do
      service.after_generate(report, user)

      expect(report.edits.first).to have_attributes(user: user, source: 'ai', kind: 'generation')
    end
  end

  describe '#after_revise' do
    it 'adds an AI entry to the version history, under the user who asked' do
      service.after_revise(report, user)

      expect(report.edits.first).to have_attributes(user: user, source: 'ai', kind: 'content')
    end
  end

  describe '#after_refresh_data' do
    it 'adds an entry to the version history, under the user who refreshed' do
      service.after_refresh_data(report, user)

      expect(report.edits.first).to have_attributes(user: user, source: 'human', kind: 'data_refresh')
    end
  end
end
