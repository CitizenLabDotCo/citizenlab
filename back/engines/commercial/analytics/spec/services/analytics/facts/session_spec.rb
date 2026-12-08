# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analytics::MultipleQueries, '#run' do
  before do
    create_list(:session, 5)
  end

  it 'counts sessions, visitors and users' do
    results = run_fact_query({
      fact: 'session',
      aggregations: {
        all: 'count',
        monthly_user_hash: 'count'
      }
    })
    expect(results).to contain_exactly({ 'count' => 5, 'count_monthly_user_hash' => 1 })
  end

  it 'excludes sessions of admins and moderators' do
    create(:session, user_id: create(:user).id)
    create_admins_and_moderators.each { |user| create(:session, user_id: user.id) }

    results = run_fact_query({
      fact: 'session',
      aggregations: {
        all: 'count'
      }
    }, exclude_admins_and_moderators: true)
    expect(results).to contain_exactly({ 'count' => 6 }) # 5 anonymous sessions and 1 of a citizen
  end
end
