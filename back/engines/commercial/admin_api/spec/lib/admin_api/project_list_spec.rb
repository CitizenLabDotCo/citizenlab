# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::ProjectList do
  let(:area) { create(:area) }
  let!(:project) do
    create(:project, title_multiloc: { 'en' => 'The new square' }, description_preview_multiloc: { 'en' => 'Trees and benches' },
      admin_publication_attributes: { publication_status: 'archived' }, areas: [area], created_at: 2.days.ago)
  end
  let!(:other) do
    create(:project, admin_publication_attributes: { publication_status: 'draft' }, visible_to: 'admins', listed: false, created_at: 1.day.ago)
  end

  before do
    create(:phase, project: project, title_multiloc: { 'en' => 'Ideas' }, participation_method: 'ideation',
      start_at: Time.zone.local(2026, 3, 1), end_at: Time.zone.local(2026, 4, 1))
    create(:native_survey_phase, project: project, placement_type: 'standalone', start_at: Date.new(2026, 2, 1), end_at: nil)
    create(:event, :with_location, project: project, title_multiloc: { 'en' => 'A walk' },
      start_at: Time.utc(2026, 3, 10, 17), end_at: Time.utc(2026, 3, 10, 19), online_link: nil)
    create(:project, hidden: true)
  end

  it 'gives each project that is not hidden, the newest first, with its phases, events and areas' do
    list = described_class.new.to_h

    expect(list).to include(total: 2, page: 1, per_page: 100)
    expect(list[:projects].pluck(:id)).to eq [other.id, project.id]
    expect(list[:projects].second).not_to have_key(:description_preview_multiloc)
    expect(list[:projects].second).to include(
      title_multiloc: { 'en' => 'The new square' },
      publication_status: 'archived', visible_to: 'public', listed: true, include_all_areas: false, area_ids: [area.id],
      url: end_with("/projects/#{project.slug}")
    )
    expect(list[:projects].second[:phases]).to match [
      include(participation_method: 'native_survey', placement_type: 'standalone', start_at: '2026-02-01', end_at: nil),
      include(title_multiloc: { 'en' => 'Ideas' }, participation_method: 'ideation', placement_type: 'on_timeline', start_at: '2026-03-01', end_at: '2026-03-31')
    ]
    expect(list[:projects].second[:events]).to match [
      include(title_multiloc: { 'en' => 'A walk' }, in_person: true, online: false, start_at: start_with('2026-03-10'))
    ]
    expect(list[:projects].first).to include(publication_status: 'draft', visible_to: 'admins', listed: false, phases: [], events: [], area_ids: [])
  end

  it 'gives only the projects of the ids: an id that is missing is a project that is gone' do
    list = described_class.new(ids: [other.id, SecureRandom.uuid]).to_h

    expect(list[:projects].pluck(:id)).to eq [other.id]
    expect(list[:total]).to eq 1
  end

  it 'gives a page' do
    stub_const("#{described_class}::PER_PAGE", 1)

    expect(described_class.new(page: '2').to_h).to include(projects: [include(id: project.id)], total: 2, page: 2, per_page: 1)
  end

  it 'gives the projects with the words of a search in a title, the newest first' do
    newer = create(:project, title_multiloc: { 'en' => 'Square of the station' }, created_at: 1.hour.ago)

    expect(described_class.new(search: 'squa').to_h).to include(projects: [include(id: newer.id), include(id: project.id)], total: 2)
    expect(described_class.new(search: '').to_h[:total]).to eq 3
  end

  it 'refuses what it cannot read' do
    refused = [
      { page: '0' }, { page: 'two' }, { ids: 'all' }, { ids: ['not-an-id'] }, { ids: Array.new(101) { SecureRandom.uuid } },
      { search: ['square'] }, { search: 'a' * 201 }
    ]
    refused.each do |input|
      expect { described_class.new(**input).to_h }.to raise_error(AdminApi::Refused) { expect(_1.code).to eq 'invalid' }
    end
  end
end
