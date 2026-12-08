# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analytics::MultipleQueries, '#run' do
  before do
    # Using UTC explicitly, because (unfortunately) the fact_posts view uses UTC when
    # converting created_at to dates instead of tenant timezone.
    @times = [
      Time.utc(2022, 9, 1),
      Time.utc(2022, 9, 15),
      Time.utc(2022, 10, 1),
      Time.utc(2022, 10, 15)
    ]

    @times.each { |time| create(:dimension_date, date: time) }

    # Set up type dimensions
    [{ name: 'idea', parent: 'post' }, { name: 'proposal', parent: 'post' }].each do |type|
      create(:dimension_type, name: type[:name], parent: type[:parent])
    end
  end

  it 'returns posts by month' do
    # Create 3 posts in 2 months
    create(:idea, created_at: @times[0])
    create(:proposal, created_at: @times[1])
    create(:idea, created_at: @times[2])
    create(:proposal, created_at: @times[2])
    results = run_fact_query({
      fact: 'post',
      groups: 'dimension_date_created.month',
      aggregations: {
        all: 'count'
      }
    })
    expect(results).to contain_exactly({ 'dimension_date_created.month' => '2022-09', 'count' => 2 }, { 'dimension_date_created.month' => '2022-10', 'count' => 2 })
  end

  it 'excludes posts of admins and moderators' do
    create(:idea, created_at: @times[0], author: create(:user))
    create(:idea, created_at: @times[0], author: create(:user), anonymous: true)
    create_admins_and_moderators.each do |author|
      create(:idea, created_at: @times[0], author: author)
      create(:proposal, created_at: @times[0], author: author)
    end

    results = run_fact_query({
      fact: 'post',
      aggregations: {
        all: 'count'
      }
    }, exclude_admins_and_moderators: true)
    expect(results).to contain_exactly({ 'count' => 2 })
  end

  it 'does not return survey responses' do
    # Create 2 posts inc 1 ignored survey
    create(:idea_status_proposed)
    project = create(:project_with_current_phase,
      phases_config: {
        sequence: 'ispc',
        i: { factory: :phase },
        s: { factory: :native_survey_phase },
        p: { factory: :proposals_phase }
      })
    create(:idea, created_at: @times[0], project: project, phases: [project.phases[0]])
    create(:native_survey_response, created_at: @times[0], project: project, phases: [project.phases[1]], creation_phase: project.phases[1])
    create(:proposal, created_at: @times[0], project: project, phases: [project.phases[2]], creation_phase: project.phases[2])

    results = run_fact_query({
      fact: 'post',
      groups: 'dimension_date_created.month',
      aggregations: {
        all: 'count'
      }
    })
    expect(results).to contain_exactly({ 'dimension_date_created.month' => '2022-09', 'count' => 2 })
  end
end
