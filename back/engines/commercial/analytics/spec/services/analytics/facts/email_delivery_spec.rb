# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analytics::MultipleQueries, '#run' do
  before_all do
    create(:delivery)
    campaign1 = create(:manual_project_participants_campaign) # Has a project context associated
    campaign2 = create(:comment_on_idea_you_follow_campaign)
    create(:delivery, campaign: campaign1)
    create(:delivery, campaign: campaign1)
    create(:delivery, campaign: campaign2)
  end

  it 'counts sent email deliveries' do
    results = run_fact_query({
      fact: 'email_delivery',
      aggregations: {
        all: 'count'
      }
    })
    expect(results).to eq([{ 'count' => 4 }])
  end

  it 'counts custom email deliveries' do
    results = run_fact_query({
      fact: 'email_delivery',
      filters: {
        automated: false
      },
      aggregations: {
        all: 'count'
      }
    })
    expect(results).to eq([{ 'count' => 3 }])
  end

  it 'counts email campaigns' do
    results = run_fact_query({
      fact: 'email_delivery',
      aggregations: {
        campaign_id: 'count'
      }
    })
    expect(results).to eq([{ 'count_campaign_id' => 3 }])
  end

  it 'excludes email deliveries to admins and moderators' do
    create_admins_and_moderators.each { |user| create(:delivery, user: user) }

    results = run_fact_query({
      fact: 'email_delivery',
      aggregations: {
        all: 'count'
      }
    }, exclude_admins_and_moderators: true)
    expect(results).to eq([{ 'count' => 4 }])
  end

  it 'filters emails by project' do
    results = run_fact_query({
      fact: 'email_delivery',
      filters: {
        'dimension_project.id': Project.first.id
      },
      aggregations: {
        all: 'count'
      }
    })
    expect(results).to contain_exactly({ 'count' => 2 })
  end
end
