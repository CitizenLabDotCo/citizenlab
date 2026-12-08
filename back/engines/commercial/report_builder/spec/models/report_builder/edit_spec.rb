# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Edit do
  let_it_be(:report) { create(:report) }
  let_it_be(:user) { create(:admin) }

  def record(by: user, source: 'human', kind: 'content')
    described_class.record(report, user: by, source: source, kind: kind)
  end

  describe '.record' do
    it 'creates an entry for the first change' do
      expect { record }.to change { report.edits.count }.by(1)
      expect(report.edits.first).to have_attributes(user: user, source: 'human', kind: 'content')
    end

    it 'extends the latest entry for a change within the batch window' do
      first = travel_to(9.minutes.ago) { record }

      expect { record }.not_to change { report.edits.count }
      expect(first.reload.updated_at).to be > first.created_at
    end

    it 'keeps extending an entry for as long as the changes keep coming' do
      travel_to(16.minutes.ago) { record }
      travel_to(8.minutes.ago) { record }

      expect { record }.not_to change { report.edits.count }
    end

    it 'creates an entry for a change after the batch window' do
      travel_to(11.minutes.ago) { record }

      expect { record }.to change { report.edits.count }.by(1)
    end

    where(:difference) do
      [
        [{ by: :other_user }],
        [{ source: 'ai' }],
        [{ kind: 'details' }]
      ]
    end

    with_them do
      it 'creates an entry for a change that differs from the latest one' do
        travel_to(1.minute.ago) { record }
        difference[:by] = create(:admin) if difference[:by]

        expect { record(**difference) }.to change { report.edits.count }.by(1)
      end
    end

    it 'does not extend an entry that is no longer the latest' do
      travel_to(3.minutes.ago) { record }
      travel_to(2.minutes.ago) { record(source: 'ai') }

      expect { record }.to change { report.edits.count }.by(1)
    end

    it 'does not extend the entry of another report' do
      travel_to(1.minute.ago) { described_class.record(create(:report), user: user, source: 'human', kind: 'content') }

      expect { record }.to change { report.edits.count }.by(1)
    end

    it 'reports a failure instead of raising' do
      expect(ErrorReporter).to receive(:report)

      expect { record(kind: 'unknown') }.not_to raise_error
      expect(report.edits.reload).to be_empty
    end
  end

  describe '.history' do
    it 'lists the entries of the last 30 days, the latest change first' do
      old = travel_to(31.days.ago) { create(:report_edit, report: report) }
      earlier = travel_to(2.days.ago) { create(:report_edit, report: report) }
      later = travel_to(1.day.ago) { create(:report_edit, report: report) }
      earlier.touch

      expect(report.edits.history).to eq [earlier, later]
      expect(report.edits.history).not_to include(old)
    end
  end

  it 'is deleted with its report' do
    edit = create(:report_edit)

    edit.report.destroy!

    expect(described_class.where(id: edit.id)).to be_empty
  end

  it 'outlives its user, without a name' do
    edit = create(:report_edit)

    edit.user.destroy!

    expect(edit.reload.user).to be_nil
  end
end
