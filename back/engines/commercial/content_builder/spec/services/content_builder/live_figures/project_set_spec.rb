# frozen_string_literal: true

require 'rails_helper'

describe ContentBuilder::LiveFigures::ProjectSet do
  describe '.for_platform' do
    let!(:published) { create(:project) }
    let!(:archived) { create(:project, admin_publication_attributes: { publication_status: 'archived' }) }
    let!(:unlisted) { create(:project, listed: false) }
    let!(:in_draft_folder) { create(:project) }

    before do
      create(:project_folder, admin_publication_attributes: { publication_status: 'draft' }, projects: [in_draft_folder])
      create(:project, :draft)
      create(:private_admins_project)
      create(:private_groups_project)
      create(:project, hidden: true)
    end

    it 'holds the listed public projects, published or archived' do
      expect(described_class.for_platform).to contain_exactly(published, archived)
    end

    it 'adds the link-only projects when asked' do
      expect(described_class.for_platform(include_unlisted: true))
        .to contain_exactly(published, archived, unlisted, in_draft_folder)
    end
  end
end
