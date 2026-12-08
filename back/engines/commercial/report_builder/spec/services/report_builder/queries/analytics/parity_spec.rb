# frozen_string_literal: true

require 'rails_helper'

# Temporary, while the analytics queries move off the query engine. For every class
# and set of props, #run_query must return what the class's JSON query returns
# through the engine. Goes together with the engine and the JSON queries.
RSpec.describe ReportBuilder::Queries::Analytics::Base, '#run_query (parity with the query engine)' do
  today = Time.now.utc.to_date
  own_event_ranges = {
    upcoming_start_at: today.to_s,
    upcoming_end_at: (today + 4.years).to_s,
    completed_start_at: '2010-01-01',
    completed_end_at: today.to_s
  }
  date_cases = {
    'a start date' => { start_at: '2022-09-15' },
    'an end date' => { end_at: '2022-10-15' },
    'both dates' => { start_at: '2022-09-15', end_at: '2022-10-15' },
    'Date objects' => { start_at: Date.new(2022, 9, 15), end_at: Date.new(2022, 10, 15) },
    'ISO datetimes' => { start_at: '2022-09-15T00:00:00.000Z', end_at: '2022-10-15T23:59:59.000Z' },
    'a word that parses as a date' => { start_at: 'Monday' }
  }
  recent_date_cases = {
    'a recent start date' => { start_at: (today - 1.day).to_s },
    'a recent end date' => { end_at: (today - 1.day).to_s }
  }
  resolution_cases = {
    'a daily resolution' => { resolution: 'day' },
    'a weekly resolution' => { resolution: 'week' }
  }
  compare_cases = {
    'a compared period' => { compare_start_at: '2022-09-01', compare_end_at: '2022-09-30' }
  }

  # Per class: the props every case gets, the cases, and whether the fact has users.
  classes = {
    'FirstSessionDate' => { cases: {}, users: true },
    'Events' => {
      base: own_event_ranges,
      cases: {
        **date_cases,
        'a project' => { project_id: :project_a },
        'several projects' => { project_id: %i[project_a project_b] }
      },
      users: false
    },
    'ProjectStatus' => {
      cases: { **recent_date_cases, 'a project' => { project_id: :project_a } },
      users: false
    },
    'Invitations' => {
      cases: { **date_cases, **compare_cases },
      users: true
    },
    'EmailDeliveries' => {
      cases: { **date_cases, **resolution_cases, 'a project' => { project_id: :project_a } },
      users: true
    },
    'InputStatus' => {
      cases: {
        **date_cases,
        'a project' => { project_id: :project_a },
        'several projects' => { project_id: %i[project_a project_b] }
      },
      users: true
    },
    'ReactionsByTime' => {
      cases: { **date_cases, **resolution_cases, 'a project' => { project_id: :project_a } },
      users: true
    },
    'Participation' => {
      cases: {
        **date_cases,
        **resolution_cases,
        **compare_cases,
        'a project' => { project_id: :project_a }
      },
      users: true
    }
  }

  let_it_be(:project_a) { create(:project) }
  let_it_be(:project_b) { create(:project) }
  let_it_be(:project_c) { create(:project) }

  before_all do
    Analytics::PopulateDimensionsService.populate_types
    dates = (Date.new(2022, 8, 1)..Date.new(2022, 12, 31)).to_a + ((today - 40.days)..(today + 10.days)).to_a
    Analytics::DimensionDate.insert_all(
      dates.uniq.map { |date| { date: date, week: date.beginning_of_week, month: date.strftime('%Y-%m'), year: date.year.to_s } }
    )

    at = ->(month, day) { Time.utc(2022, month, day, 12) }
    citizen = create(:user)
    admin = create(:admin)
    moderator = create(:project_moderator, projects: [project_a])

    # Posts and participations: several months and weeks, several days in a bucket.
    proposed = create(:idea_status_proposed)
    accepted = create(:idea_status, code: 'accepted', color: '#04884C')
    create(:proposals_status)
    idea1 = create(:idea, created_at: at[9, 1], project: project_a, author: citizen, idea_status: proposed)
    idea2 = create(:idea, created_at: at[9, 2], project: project_b, author: admin, idea_status: proposed)
    idea3 = create(:idea, created_at: at[9, 20], project: project_a, author: moderator, idea_status: accepted)
    create(:official_feedback, idea: idea3, created_at: at[9, 25])
    create(:idea, created_at: at[10, 5], project: project_b, author: nil, idea_status: proposed)
    idea5 = create(:idea, created_at: at[11, 15], project: project_a, author: citizen, idea_status: accepted)
    create(:activity, item: idea5, action: 'changed_status', acted_at: at[11, 20], created_at: at[11, 20])
    create(:idea, created_at: at[10, 5], project: project_a, publication_status: 'draft', idea_status: proposed)
    create(:idea, created_at: at[10, 10], project: project_c, author: citizen, idea_status: proposed)
    create(:proposal, created_at: at[9, 1])
    create(:native_survey_response, created_at: at[9, 1])

    comment = create(:comment, idea: idea1, author: citizen, created_at: at[9, 1])
    create(:comment, idea: idea1, author: admin, created_at: at[10, 5])
    create(:comment, idea: idea3, author: nil, created_at: at[11, 15])
    create(:reaction, reactable: idea1, user: citizen, mode: 'up', created_at: at[9, 2])
    create(:reaction, reactable: idea1, user: admin, mode: 'down', created_at: at[9, 20])
    create(:reaction, reactable: idea3, user: moderator, mode: 'up', created_at: at[10, 5])
    create(:reaction, reactable: comment, user: citizen, mode: 'up', created_at: at[9, 2])
    create(:reaction, reactable: idea5, user: citizen, mode: 'up', created_at: at[11, 15])
    create(:reaction, reactable: idea2, user: citizen, mode: 'down', created_at: at[11, 16])
    create(:basket, user: citizen, created_at: at[9, 1])
    create(:basket, user: admin, created_at: at[10, 5])

    # Sessions, including one without a user and one whose user no longer exists.
    create(:session, created_at: at[9, 1], user_id: citizen.id)
    create(:session, created_at: at[8, 15], user_id: admin.id)
    create(:session, created_at: at[10, 1])
    create(:session, created_at: at[11, 1], user_id: SecureRandom.uuid)

    # Events, including one that starts after the last date in the dates table.
    create(:event, created_at: at[9, 1], project: project_a, start_at: at[9, 10], end_at: at[9, 10])
    create(:event, created_at: at[10, 1], project: project_b, start_at: at[10, 20], end_at: at[10, 20])
    create(:event, created_at: at[11, 1], project: project_a, start_at: today + 5.days, end_at: today + 5.days)
    create(:event, created_at: at[11, 2], project: project_b, start_at: today + 400.days, end_at: today + 400.days)
    create(:event, created_at: at[10, 10], project: project_c, start_at: at[10, 12], end_at: at[10, 12])

    # Invitations: pending, accepted, an invited admin, and a user who wasn't invited.
    create(:invite, created_at: at[9, 1])
    create(:accepted_invite, created_at: at[9, 1], accepted_at: at[10, 1])
    create(:accepted_invite, invitee: create(:admin, invite_status: 'accepted'), created_at: at[9, 20], accepted_at: at[9, 21])
    create(:invite, created_at: at[11, 1])

    # Email deliveries: with and without a project, automated and not, to an admin.
    project_campaign = create(:manual_project_participants_campaign, context: project_a)
    create(:delivery, sent_at: at[9, 1], user: citizen)
    create(:delivery, sent_at: at[9, 20], user: citizen, campaign: project_campaign)
    create(:delivery, sent_at: at[10, 1], user: admin, campaign: project_campaign)
    create(:delivery, sent_at: at[11, 15], campaign: create(:comment_on_idea_you_follow_campaign))

    # Project statuses: archived, and draft with a finished phase.
    create(:single_phase_ideation_project, admin_publication_attributes: { publication_status: 'archived' })
    create(
      :single_phase_ideation_project,
      admin_publication_attributes: { publication_status: 'draft' },
      phase_attrs: { start_at: today - 20.days, end_at: today - 10.days }
    )
  end

  def engine_result(klass, props)
    exclude = props.fetch(:exclude_admins_and_moderators, false)
    json_query = klass.new(build(:user)).send(:query, **props)
    results, errors, _paginations = Analytics::MultipleQueries.new(exclude_admins_and_moderators: exclude).run(json_query)
    raise "Error processing Analytics query: #{errors.to_json}" if errors.present?

    results
  end

  def new_result(klass, props)
    klass.new(build(:user)).run_query(**props)
  end

  # Neither side orders grouped rows. Within a week or month bucket, which date the
  # engine reports as "first" is up to the database, so it is compared by its bucket.
  def normalise(result)
    return result unless result.is_a?(Array)
    return result.map { |item| normalise(item) } unless result.all?(Hash)

    result.map { |row| normalise_row(row) }.sort_by(&:to_s)
  end

  def normalise_row(row)
    date = row['first_dimension_date_created_date']
    return row unless date

    bucket =
      if row.key?('dimension_date_created.week')
        date.beginning_of_week
      elsif row.key?('dimension_date_created.month')
        date.beginning_of_month
      else
        date
      end
    row.merge('first_dimension_date_created_date' => bucket)
  end

  def resolve(props)
    props.transform_values do |value|
      case value
      when Symbol then send(value).id
      when Array then value.map { |item| item.is_a?(Symbol) ? send(item).id : item }
      else value
      end
    end
  end

  classes.each do |class_name, config|
    describe class_name do
      let(:klass) { ReportBuilder::Queries::Analytics.const_get(class_name) }
      let(:base_props) { config.fetch(:base, {}) }

      exclusions = config[:users] ? [false, true] : [false]
      { 'no extra props' => {}, **config[:cases] }.each do |case_name, case_props|
        exclusions.each do |exclude|
          it "matches the engine with #{case_name}#{', leaving out admins and moderators' if exclude}" do
            props = { **base_props, **resolve(case_props), exclude_admins_and_moderators: exclude }

            expect(normalise(new_result(klass, props))).to eq(normalise(engine_result(klass, props)))
          end
        end

        next if case_props.empty?

        # Without this, a prop the rewrite ignores would still match the engine.
        it "changes the engine's result with #{case_name}" do
          expect(engine_result(klass, { **base_props, **resolve(case_props) }))
            .not_to eq(engine_result(klass, base_props))
        end
      end

      if config[:users]
        it "changes the engine's result when leaving out admins and moderators" do
          expect(engine_result(klass, { **base_props, exclude_admins_and_moderators: true }))
            .not_to eq(engine_result(klass, base_props))
        end
      end

      if config[:cases].key?('a start date')
        it 'raises on both sides for a date that cannot be parsed' do
          props = { **base_props, start_at: 'garbage' }

          expect { engine_result(klass, props) }.to raise_error(RuntimeError)
          expect { new_result(klass, props) }.to raise_error(RuntimeError)
        end
      end
    end
  end
end
