# frozen_string_literal: true

require 'rails_helper'

describe IdeasFinder do
  subject(:result) { described_class.new(params, **options) }

  let(:params) { { content_warnings: true } }
  let(:project) { create(:project) }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:options) { { current_user: moderator } }
  let(:result_record_ids) { result.find_records.pluck(:id) }
  let!(:flagged_input) { create(:idea, project: project) }

  before do
    create(:inappropriate_content_flag, flaggable: flagged_input)
    create(:inappropriate_content_flag, flaggable: create(:idea, project: project), deleted_at: Time.current)
    create(:inappropriate_content_flag, flaggable: create(:idea))
    create(:idea, project: project)
  end

  describe '#content_warnings_condition' do
    it 'returns the inputs with an active flag in the projects the user moderates' do
      expect(result_record_ids).to eq [flagged_input.id]
    end

    context 'when the filter is off' do
      let(:params) { { content_warnings: false } }

      it 'does not filter the records' do
        expect(result_record_ids).to match_array Idea.ids
      end
    end

    context 'without a current user' do
      let(:options) { {} }

      it 'returns no records' do
        expect(result_record_ids).to be_empty
      end
    end
  end
end
