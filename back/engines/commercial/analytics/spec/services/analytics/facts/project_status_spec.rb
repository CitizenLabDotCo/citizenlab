# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analytics::MultipleQueries, '#run' do
  before_all do
    create(:single_phase_ideation_project, admin_publication_attributes: { publication_status: 'archived' }) # open ended but archived
    create(:single_phase_ideation_project, admin_publication_attributes: { publication_status: 'draft' }, phase_attrs: { start_at: '2022-01-01', end_at: '2022-01-31' }) # ended but draft
    create(:single_phase_ideation_project) # published but open ended date
    create(:phase, start_at: '2022-01-01', end_at: '2022-01-31') # phase published + finished
  end

  it 'gets counts by project status' do
    results = run_fact_query({
      fact: 'project_status',
      groups: 'status',
      aggregations: {
        all: 'count'
      }
    })
    expect(results).to contain_exactly({ 'status' => 'draft', 'count' => 1 }, { 'status' => 'published', 'count' => 2 }, { 'status' => 'archived', 'count' => 1 })
  end

  it 'gets projects that are finished' do
    results = run_fact_query({
      fact: 'project_status',
      filters: {
        finished: true
      },
      aggregations: {
        all: 'count'
      }
    })
    expect(results).to eq([{ 'count' => 2 }])
  end

  it 'gets published projects that are not finished' do
    results = run_fact_query({
      fact: 'project_status',
      filters: {
        status: 'published',
        finished: false
      },
      aggregations: {
        all: 'count'
      }
    })
    expect(results).to eq([{ 'count' => 1 }])
  end
end
