require 'rails_helper'

RSpec.describe Insights::BasePhaseInsightsService do
  let(:service) { described_class.new(phase) }

  let(:phase) { create(:single_voting_phase, start_at: 17.days.ago, end_at: 2.days.ago) }
  let!(:permission1) { create(:permission, action: 'voting', permission_scope: phase) }
  let(:visits_service) { Insights::VisitsService.new(phase.project_id, start_at: phase.start_at, end_at: phase.end_at) }

  before { AppConfiguration.instance.update!(platform_start_at: 1.year.ago.beginning_of_day) }

  describe '#participant_id' do
    it 'returns the user_id when present' do
      expect(service.send(:participant_id, 'item_id', 'user_id', 'user_hash')).to eq('user_id')
    end

    it 'returns user_hash when user_id is not present' do
      expect(service.send(:participant_id, 'item_id', nil, 'user_hash')).to eq('user_hash')
    end

    it 'returns item ID when neither user_id nor user_hash is present' do
      expect(service.send(:participant_id, 'item_id', nil, nil)).to eq('item_id')
    end
  end

  describe '#base_metrics' do
    let(:user1) { create(:user) }

    let(:participation1) { create(:basket_participation, acted_at: 20.days.ago, user: user1) } # before phase start
    let(:participation2) { create(:basket_participation, acted_at: 10.days.ago, user: user1) } # during phase (in week before last)
    let(:participation3) { create(:basket_participation, acted_at: 5.days.ago, user: user1) } # during phase & in last 7 days
    let(:participation4) { create(:basket_participation, acted_at: 1.day.ago, user: user1) } # after phase end

    let(:user2) { create(:user) }
    let(:participation5) { create(:basket_participation, acted_at: 10.days.ago, user: user2) } # during phase (in week before last)
    let(:participation6) { create(:basket_participation, acted_at: 4.days.ago, user: user2) } # during phase & in last 7 days

    let(:participation7) { create(:basket_participation, acted_at: 4.days.ago, user: nil, participant_id: SecureRandom.uuid) } # Anonymous or no user, in last 7 days & before phase end

    let(:participations) { { voting: [participation1, participation2, participation3, participation4, participation5, participation6, participation7] } }
    let(:participant_ids) { participations[:voting].pluck(:participant_id).uniq }

    it 'calculates base metrics correctly' do
      # Setup some visits
      session1 = create(:session, user_id: user1.id)
      create(:pageview, session: session1, created_at: 10.days.ago, project_id: phase.project.id) # during phase (in week before last)
      create(:pageview, session: session1, created_at: 5.days.ago, project_id: phase.project.id) # during phase & in last 7 days

      session2 = create(:session, user_id: user2.id)
      create(:pageview, session: session2, created_at: 10.days.ago, project_id: phase.project.id) # during phase (in week before last)
      create(:pageview, session: session2, created_at: 4.days.ago, project_id: phase.project.id) # during phase & in last 7 days

      session3 = create(:session, user_id: nil) # anonymous visitor
      create(:pageview, session: session3, created_at: 4.days.ago, project_id: phase.project.id) # during phase & in last 7 days

      session4 = create(:session, user_id: create(:user).id) # visitor who did not participate
      create(:pageview, session: session4, created_at: 10.days.ago, project_id: phase.project.id) # during phase (in week before last)

      result = service.send(:base_metrics, participations, participant_ids, visits_service)

      expect(result).to eq(
        {
          visitors: 4,
          visitors_7_day_percent_change: 33.3, # From 3 unique visitors 7-days ago, to 4 now = 33.3% change
          participants: 3,
          participants_7_day_percent_change: 50.0, # From 2 (7 to 14 days ago) to 3 (last 7-day period) unique participants = 50% increase
          participation_rate_as_percent: 75.0,
          participation_rate_7_day_percent_change: 12.5 # participation_rate_7_days_ago=0.6666666666666666, participation_rate_now=0.75 = (((0.75 - 0.6666666666666666).to_f / 0.6666666666666666) * 100.0).round(1)
        }
      )
    end

    it 'handles zero visitors as expected' do
      result = service.send(:base_metrics, participations, participant_ids, visits_service)

      expect(result).to eq(
        {
          visitors: 0,
          visitors_7_day_percent_change: 0.0, # From 0 (7 to 14 days ago) to 0 (last 7-day period) unique visitors = 0% change
          participants: 3,
          participants_7_day_percent_change: 50.0,
          participation_rate_as_percent: 'participant_count_compared_with_zero_visitors',
          participation_rate_7_day_percent_change: 'no_visitors_in_one_or_both_periods'
        }
      )
    end
  end

  describe '#base_7_day_changes' do
    it 'calculates 7 day changes correctly' do
      participations = {
        voting: [
          create(:basket_participation, acted_at: 10.days.ago),
          create(:basket_participation, acted_at: 5.days.ago),
          create(:basket_participation, acted_at: 4.days.ago)
        ]
      }

      # Setup 3 visits (only 1 is > 7 days ago)
      create(:pageview, session: create(:session, monthly_user_hash: 'hash1'), created_at: 10.days.ago, project_id: phase.project.id)
      create(:pageview, session: create(:session, monthly_user_hash: 'hash2'), created_at: 5.days.ago, project_id: phase.project.id)
      create(:pageview, session: create(:session, monthly_user_hash: 'hash3'), created_at: 4.days.ago, project_id: phase.project.id)

      result = service.send(:base_7_day_changes, participations, 3, 3)

      expect(result).to eq(
        {
          visitors_7_day_percent_change: 200.0, # From 1 unique visitor 7-days ago, to 3 now = 200% change
          participants_7_day_percent_change: 200.0, # from 1 unique participants 7-days ago, to 3 now = 200% increase
          participation_rate_7_day_percent_change: 0.0 # participation_rate_last_7_days: 1.0, participation_rate_previous_7_days: 1.0 = 0% change
        }
      )
    end

    it 'handles zero visitors as expected' do
      participations = {
        voting: [
          create(:basket_participation, acted_at: 10.days.ago),
          create(:basket_participation, acted_at: 5.days.ago),
          create(:basket_participation, acted_at: 4.days.ago)
        ]
      }

      # No visits before 7-days ago
      page_view = create(:pageview, session: create(:session), created_at: 5.days.ago, project_id: phase.project.id)

      result = service.send(:base_7_day_changes, participations, 1, 3)

      expect(result).to eq(
        {
          visitors_7_day_percent_change: 'current_value_compared_with_zero',
          participants_7_day_percent_change: 200.0,
          participation_rate_7_day_percent_change: 'no_visitors_in_one_or_both_periods'
        }
      )

      # No visits in last 7 days
      page_view.update!(created_at: 10.days.ago)

      result = service.send(:base_7_day_changes, participations, 1, 3)

      expect(result).to eq(
        {
          visitors_7_day_percent_change: 0.0,
          participants_7_day_percent_change: 200.0,
          participation_rate_7_day_percent_change: 200.0 # participation_rate_7_days_ago=1.0, participation_rate_now=3.0 = (((3.0 - 1.0).to_f / 1.0) * 100.0).round(1) = 200% change
        }
      )

      # No visits in either period
      page_view.destroy!

      result = service.send(:base_7_day_changes, participations, 0, 3)

      expect(result).to eq(
        {
          visitors_7_day_percent_change: 0.0, # NOTE: This will be overriden as 'current_value_compared_with_zero' if no visitors to phase at all
          participants_7_day_percent_change: 200.0,
          participation_rate_7_day_percent_change: 'no_visitors_in_one_or_both_periods'
        }
      )
    end
  end

  # A phase action only gets a permission row of its own once an admin overrides
  # it; until then it follows the global 'visiting' permission.
  # See Permissions::PermissionInheritanceService.
  describe '#phase_permissions' do
    let!(:visiting_permission) { create(:global_permission, action: 'visiting') }

    before { Permissions::PermissionInheritanceService.clear_source_permission_cache }

    it 'combines the overridden permissions of the phase with the inherited ones' do
      permissions = service.send(:phase_permissions)

      expect(permissions.map(&:action)).to match_array %w[voting commenting_idea]
      expect(permissions.find { |permission| permission.action == 'voting' }).not_to be_inherited
      expect(permissions.find { |permission| permission.action == 'commenting_idea' }).to be_inherited
    end

    it 'inherits every action when the phase has overridden none' do
      permission1.destroy!

      permissions = service.send(:phase_permissions)

      expect(permissions.map(&:action)).to match_array %w[voting commenting_idea]
      expect(permissions).to all(be_inherited)
    end

    it 'excludes attending_event, whether it is inherited or overridden' do
      expect(service.send(:phase_permissions).map(&:action)).not_to include 'attending_event'

      create(:permission, action: 'attending_event', permission_scope: phase)

      expect(service.send(:phase_permissions).map(&:action)).not_to include 'attending_event'
    end

    it 'excludes actions that are disabled on the phase, including overridden ones' do
      create(:permission, action: 'commenting_idea', permission_scope: phase)
      phase.update!(commenting_enabled: false)

      expect(service.send(:phase_permissions).map(&:action)).to eq %w[voting]
    end
  end

  describe '#demographics_data' do
    it 'only includes data related to fields used in phase-level action permissions' do
      permission1.update!(custom_fields_behavior: 'custom')

      field1 = create(:custom_field, resource_type: 'User', key: 'single_select1', code: nil, input_type: 'select', title_multiloc: { en: 'Single Select 1' })
      create(:custom_field, resource_type: 'User', key: 'single_select2', code: nil, input_type: 'select', title_multiloc: { en: 'Single Select 2' })

      create(:permissions_custom_field, permission: permission1, custom_field: field1)

      permission2 = create(:permission, action: 'commenting_idea', permission_scope: phase)
      permission2.update!(custom_fields_behavior: 'custom')

      field3 = create(:custom_field, resource_type: 'User', key: 'single_select3', code: nil, input_type: 'select', title_multiloc: { en: 'Single Select 3' })
      create(:permissions_custom_field, permission: permission2, custom_field: field3)

      participation = create(:basket_participation)

      flattened_participations = [participation]
      participant_ids = flattened_participations.pluck(:participant_id).uniq
      result = service.send(:demographics_data, flattened_participations, participant_ids)

      expect(result.pluck(:key)).to match_array(%w[single_select1 single_select3])
    end

    # See Permissions::PermissionInheritanceService.
    context 'when the phase has not overridden all of its permissions' do
      let!(:visiting_permission) { create(:global_permission, action: 'visiting', custom_fields_behavior: 'custom') }

      let(:participations) { [create(:basket_participation)] }
      let(:participant_ids) { participations.pluck(:participant_id).uniq }

      before { Permissions::PermissionInheritanceService.clear_source_permission_cache }

      it "includes the fields of the global 'visiting' permission for the inherited actions" do
        permission1.destroy! # The phase now inherits all of its permissions

        inherited_field = create(:custom_field, resource_type: 'User', key: 'inherited_select', code: nil, input_type: 'select')
        create(:custom_field, resource_type: 'User', key: 'unrelated_select', code: nil, input_type: 'select')
        create(:permissions_custom_field, permission: visiting_permission, custom_field: inherited_field)

        result = service.send(:demographics_data, participations, participant_ids)

        expect(result.pluck(:key)).to eq %w[inherited_select]
      end

      it "includes no fields when the global 'visiting' permission has its demographic questions disabled" do
        permission1.destroy!
        visiting_permission.update!(custom_fields_behavior: 'disabled')
        create(:custom_field, resource_type: 'User', key: 'unrelated_select', code: nil, input_type: 'select')

        result = service.send(:demographics_data, participations, participant_ids)

        expect(result).to be_empty
      end

      it 'prefers the fields of the overridden permission over the inherited ones' do
        phase.update!(commenting_enabled: false) # Leaves 'voting' as the only action

        permission1.update!(custom_fields_behavior: 'custom')
        overridden_field = create(:custom_field, resource_type: 'User', key: 'overridden_select', code: nil, input_type: 'select')
        create(:permissions_custom_field, permission: permission1, custom_field: overridden_field)

        inherited_field = create(:custom_field, resource_type: 'User', key: 'inherited_select', code: nil, input_type: 'select')
        create(:permissions_custom_field, permission: visiting_permission, custom_field: inherited_field)

        result = service.send(:demographics_data, participations, participant_ids)

        expect(result.pluck(:key)).to eq %w[overridden_select]
      end
    end

    it 'only includes data related to specific types of user custom fields' do
      # Should be included
      create(:custom_field, resource_type: 'User', key: 'birthyear', input_type: 'number')
      create(:custom_field, resource_type: 'User', key: 'single_select', input_type: 'select')
      create(:custom_field, resource_type: 'User', key: 'multi_select', input_type: 'multiselect')
      create(:custom_field, resource_type: 'User', key: 'checkbox', input_type: 'checkbox')

      # Should be excluded
      create(:custom_field, resource_type: 'User', key: 'numeric_not_birthyear', input_type: 'number')
      create(:custom_field, resource_type: 'User', key: 'date', input_type: 'date')
      create(:custom_field, resource_type: 'User', key: 'text', input_type: 'text')
      create(:custom_field, resource_type: 'User', key: 'multiline_text', input_type: 'multiline_text')

      participation = create(:basket_participation)

      flattened_participations = [participation]
      participant_ids = flattened_participations.pluck(:participant_id).uniq
      result = service.send(:demographics_data, flattened_participations, participant_ids)

      expect(result.pluck(:key)).to match_array(%w[birthyear single_select multi_select checkbox])
    end

    it 'includes base custom_field attributes' do
      birthyear_field = create(:custom_field, resource_type: 'User', key: 'birthyear', code: 'birthyear', input_type: 'number', title_multiloc: { en: 'Birthyear' })
      single_select_field = create(:custom_field, resource_type: 'User', key: 'single_select', code: nil, input_type: 'select', title_multiloc: { en: 'Single Select' })
      multi_select_field = create(:custom_field, resource_type: 'User', key: 'multi_select', code: nil, input_type: 'multiselect', title_multiloc: { en: 'Multi Select' })
      checkbox_field = create(:custom_field, resource_type: 'User', key: 'checkbox', code: nil, input_type: 'checkbox', title_multiloc: { en: 'Checkbox' })

      participation = create(:basket_participation)

      flattened_participations = [participation]
      participant_ids = flattened_participations.pluck(:participant_id).uniq
      result = service.send(:demographics_data, flattened_participations, participant_ids)

      expect(result).to contain_exactly(
        hash_including(id: birthyear_field.id, key: 'birthyear', code: 'birthyear', input_type: 'number', title_multiloc: { 'en' => 'Birthyear' }),
        hash_including(id: single_select_field.id, key: 'single_select', code: nil, input_type: 'select', title_multiloc: { 'en' => 'Single Select' }),
        hash_including(id: multi_select_field.id, key: 'multi_select', code: nil, input_type: 'multiselect', title_multiloc: { 'en' => 'Multi Select' }),
        hash_including(id: checkbox_field.id, key: 'checkbox', code: nil, input_type: 'checkbox', title_multiloc: { 'en' => 'Checkbox' })
      )
    end

    it 'includes base custom_field attributes even when no participations' do
      birthyear_field = create(:custom_field, resource_type: 'User', key: 'birthyear', code: 'birthyear', input_type: 'number', title_multiloc: { en: 'Birthyear' })
      single_select_field = create(:custom_field, resource_type: 'User', key: 'single_select', code: nil, input_type: 'select', title_multiloc: { en: 'Single Select' })
      multi_select_field = create(:custom_field, resource_type: 'User', key: 'multi_select', code: nil, input_type: 'multiselect', title_multiloc: { en: 'Multi Select' })
      checkbox_field = create(:custom_field, resource_type: 'User', key: 'checkbox', code: nil, input_type: 'checkbox', title_multiloc: { en: 'Checkbox' })

      flattened_participations = []
      participant_ids = []
      result = service.send(:demographics_data, flattened_participations, participant_ids)

      expect(result).to contain_exactly(
        hash_including(id: birthyear_field.id, key: 'birthyear', code: 'birthyear', input_type: 'number', title_multiloc: { 'en' => 'Birthyear' }),
        hash_including(id: single_select_field.id, key: 'single_select', code: nil, input_type: 'select', title_multiloc: { 'en' => 'Single Select' }),
        hash_including(id: multi_select_field.id, key: 'multi_select', code: nil, input_type: 'multiselect', title_multiloc: { 'en' => 'Multi Select' }),
        hash_including(id: checkbox_field.id, key: 'checkbox', code: nil, input_type: 'checkbox', title_multiloc: { 'en' => 'Checkbox' })
      )
    end

    context 'single-select field' do
      let!(:single_select_field) { create(:custom_field, resource_type: 'User', key: 'single_select', input_type: 'select', title_multiloc: { en: 'Select one' }) }
      let!(:option_a) { create(:custom_field_option, custom_field: single_select_field, key: 'a', title_multiloc: { en: 'Option A' }) }
      let!(:option_b) { create(:custom_field_option, custom_field: single_select_field, key: 'b', title_multiloc: { en: 'Option B' }) }

      let(:participation1) { create(:basket_participation, user: create(:user), user_custom_field_values: { 'single_select' => 'a' }) }
      let(:participation2) { create(:basket_participation, user: create(:user), user_custom_field_values: { 'single_select' => 'b' }) }

      let(:flattened_participations) { [participation1, participation2] }
      let(:participant_ids) { flattened_participations.pluck(:participant_id).uniq }

      context 'without reference distribution' do
        it 'includes options and series' do
          result = service.send(:demographics_data, flattened_participations, participant_ids)

          expect(result).to include(
            hash_including(
              key: 'single_select',
              options: {
                'a' => { 'title_multiloc' => { 'en' => 'Option A' }, 'ordering' => 0 },
                'b' => { 'title_multiloc' => { 'en' => 'Option B' }, 'ordering' => 1 }
              },
              series: { 'a' => 1, 'b' => 1, '_blank' => 0 },
              reference_distribution: nil # No reference distribution set
            )
          )
        end

        it 'performs as expected when no participations' do
          result = service.send(:demographics_data, [], [])

          expect(result).to include(
            hash_including(
              key: 'single_select',
              options: {
                'a' => { 'title_multiloc' => { 'en' => 'Option A' }, 'ordering' => 0 },
                'b' => { 'title_multiloc' => { 'en' => 'Option B' }, 'ordering' => 1 }
              },
              series: { 'a' => 0, 'b' => 0, '_blank' => 0 },
              reference_distribution: nil # No reference distribution set
            )
          )
        end
      end

      context 'with reference distribution' do
        before do
          create(
            :categorical_distribution,
            custom_field: single_select_field,
            population_counts: [480, 510] # Option A, Option B counts
          )
        end

        it 'includes options, series, reference distribution and r_score' do
          result = service.send(:demographics_data, flattened_participations, participant_ids)

          expect(result).to include(
            hash_including(
              key: 'single_select',
              options: {
                'a' => { 'title_multiloc' => { 'en' => 'Option A' }, 'ordering' => 0 },
                'b' => { 'title_multiloc' => { 'en' => 'Option B' }, 'ordering' => 1 }
              },
              series: { 'a' => 1, 'b' => 1, '_blank' => 0 },
              reference_distribution: { 'a' => 480, 'b' => 510 }
            )
          )
        end

        it 'performs as expected when no participations' do
          result = service.send(:demographics_data, [], [])

          expect(result).to include(
            hash_including(
              key: 'single_select',
              options: {
                'a' => { 'title_multiloc' => { 'en' => 'Option A' }, 'ordering' => 0 },
                'b' => { 'title_multiloc' => { 'en' => 'Option B' }, 'ordering' => 1 }
              },
              series: { 'a' => 0, 'b' => 0, '_blank' => 0 },
              reference_distribution: { 'a' => 480, 'b' => 510 }
            )
          )
        end
      end
    end

    context 'multiselect field' do
      let!(:multi_select_field) { create(:custom_field, resource_type: 'User', key: 'multi_select', input_type: 'multiselect', title_multiloc: { en: 'Select one' }) }
      let!(:option_x) { create(:custom_field_option, custom_field: multi_select_field, key: 'x', title_multiloc: { en: 'Option X' }) }
      let!(:option_y) { create(:custom_field_option, custom_field: multi_select_field, key: 'y', title_multiloc: { en: 'Option Y' }) }

      let(:participation1) { create(:basket_participation, user_custom_field_values: { 'multi_select' => ['x'] }) }
      let(:participation2) { create(:basket_participation, user_custom_field_values: { 'multi_select' => %w[x y] }) }
      let(:flattened_participations) { [participation1, participation2] }
      let(:participant_ids) { flattened_participations.pluck(:participant_id).uniq }

      it 'includes options and series for select and multiselect fields' do
        result = service.send(:demographics_data, flattened_participations, participant_ids)

        expect(result).to include(
          hash_including(
            key: 'multi_select',
            options: {
              'x' => { 'title_multiloc' => { 'en' => 'Option X' }, 'ordering' => 0 },
              'y' => { 'title_multiloc' => { 'en' => 'Option Y' }, 'ordering' => 1 }
            },
            series: { 'x' => 2, 'y' => 1, '_blank' => 0 },
            reference_distribution: nil # No reference distribution can be set for multiselect fields
          )
        )
      end

      it 'performs as expected when no participations' do
        result = service.send(:demographics_data, [], [])

        expect(result).to include(
          hash_including(
            key: 'multi_select',
            options: {
              'x' => { 'title_multiloc' => { 'en' => 'Option X' }, 'ordering' => 0 },
              'y' => { 'title_multiloc' => { 'en' => 'Option Y' }, 'ordering' => 1 }
            },
            series: { 'x' => 0, 'y' => 0, '_blank' => 0 },
            reference_distribution: nil # No reference distribution can be set for multiselect fields
          )
        )
      end
    end

    context 'checkbox field' do
      let!(:checkbox_field) { create(:custom_field, resource_type: 'User', key: 'checkbox', input_type: 'checkbox', title_multiloc: { en: 'Check if you agree' }) }

      let(:participation1) { create(:basket_participation, user_custom_field_values: { 'checkbox' => true }) }
      let(:participation2) { create(:basket_participation, user_custom_field_values: { 'checkbox' => false }) }
      let(:flattened_participations) { [participation1, participation2] }
      let(:participant_ids) { flattened_participations.pluck(:participant_id).uniq }

      it 'includes series' do
        result = service.send(:demographics_data, flattened_participations, participant_ids)

        expect(result).to include(
          hash_including(
            key: 'checkbox',
            series: { true => 1, false => 1, '_blank' => 0 },
            reference_distribution: nil # No reference distribution can be set for checkbox fields
          )
        )
      end

      it 'performs as expected when no participations' do
        result = service.send(:demographics_data, [], [])

        expect(result).to include(
          hash_including(
            key: 'checkbox',
            series: { true => 0, false => 0, '_blank' => 0 },
            reference_distribution: nil # No reference distribution can be set for checkbox fields
          )
        )
      end
    end
  end

  describe '#birthyear_demographics_data' do
    let!(:custom_field_birthyear) { create(:custom_field, resource_type: 'User', key: 'birthyear', input_type: 'number', title_multiloc: { en: 'Birthyear' }) }

    let(:participation1) { create(:basket_participation, user_custom_field_values: { 'birthyear' => Date.current.year - 25 }) }
    let(:participation2) { create(:basket_participation, user_custom_field_values: { 'birthyear' => Date.current.year - 25 }) }
    let(:participation3) { create(:basket_participation, user_custom_field_values: { 'birthyear' => Date.current.year - 35 }) }
    let(:participation4) { create(:basket_participation, user_custom_field_values: {}) }

    let(:participations) { { voting: [participation1, participation2, participation3, participation4] } }
    let(:participant_ids) { participations[:voting].pluck(:participant_id).uniq }

    # Ensure consistent date as stats will be different in first six months of year vs last six months
    before { travel_to(Date.parse('2025-10-01')) }

    context 'without reference distribution' do
      it 'calculates demographics data correctly' do
        participant_custom_field_values = service.send(:participants_custom_field_values, participations.values.flatten, participant_ids)
        result = service.send(:birthyear_demographics_data, participant_custom_field_values)

        expect(result).to match({
          series: {
            '0-9' => 0,
            '10-19' => 0,
            '20-29' => 2,
            '30-39' => 1,
            '40-49' => 0,
            '50-59' => 0,
            '60-69' => 0,
            '70-79' => 0,
            '80-89' => 0,
            '90+' => 0,
            '_blank' => 1
          },
          reference_distribution: nil
        })
      end

      it 'performs as expected when no participations' do
        participant_custom_field_values = service.send(:participants_custom_field_values, [], [])
        result = service.send(:birthyear_demographics_data, participant_custom_field_values)

        expect(result).to match({
          series: {
            '0-9' => 0,
            '10-19' => 0,
            '20-29' => 0,
            '30-39' => 0,
            '40-49' => 0,
            '50-59' => 0,
            '60-69' => 0,
            '70-79' => 0,
            '80-89' => 0,
            '90+' => 0,
            '_blank' => 0
          },
          reference_distribution: nil
        })
      end
    end

    context 'with reference distribution' do
      before do
        create(
          :binned_distribution,
          custom_field: custom_field_birthyear,
          bins: [18, 25, 35, 45, 55, 65, nil], # Age ranges: <18, 18-25, 25-35, 35-45, 45-65, >65
          counts: [50, 200, 400, 300, 50, 700] # Population in each bin
        )
      end

      it 'calculates demographics data correctly' do
        participant_custom_field_values = service.send(:participants_custom_field_values, participations.values.flatten, participant_ids)
        result = service.send(:birthyear_demographics_data, participant_custom_field_values)

        expect(result).to match({
          series: { '18-24' => 0, '25-34' => 2, '35-44' => 1, '45-54' => 0, '55-64' => 0, '65+' => 0, '_blank' => 1 },
          reference_distribution: { '18-24' => 50, '25-34' => 200, '35-44' => 400, '45-54' => 300, '55-64' => 50, '65+' => 700 }
        })
      end

      it 'performs as expected when no participations' do
        participant_custom_field_values = service.send(:participants_custom_field_values, [], [])
        result = service.send(:birthyear_demographics_data, participant_custom_field_values)

        expect(result).to match({
          series: { '18-24' => 0, '25-34' => 0, '35-44' => 0, '45-54' => 0, '55-64' => 0, '65+' => 0, '_blank' => 0 },
          reference_distribution: { '18-24' => 50, '25-34' => 200, '35-44' => 400, '45-54' => 300, '55-64' => 50, '65+' => 700 }
        })
      end
    end
  end

  describe '#select_or_checkbox_field_demographics_data' do
    let(:participations) { { voting: [participation1, participation2, participation3, participation4] } }
    let(:participant_ids) { participations[:voting].pluck(:participant_id).uniq }

    context 'with single-select field' do
      let!(:custom_field_single_select) { create(:custom_field, resource_type: 'User', key: 'single_select', input_type: 'select', title_multiloc: { en: 'Select one' }) }
      let!(:option_a) { create(:custom_field_option, custom_field: custom_field_single_select, key: 'a', title_multiloc: { en: 'Option A' }) }
      let!(:option_b) { create(:custom_field_option, custom_field: custom_field_single_select, key: 'b', title_multiloc: { en: 'Option B' }) }

      let(:participation1) { create(:basket_participation, user_custom_field_values: { 'single_select' => 'a' }) }
      let(:participation2) { create(:basket_participation, user_custom_field_values: { 'single_select' => 'a' }) }
      let(:participation3) { create(:basket_participation, user_custom_field_values: { 'single_select' => 'b' }) }
      let(:participation4) { create(:basket_participation, user_custom_field_values: {}) }

      it 'calculates demographics data correctly when no reference distribution' do
        participant_custom_field_values = service.send(:participants_custom_field_values, participations.values.flatten, participant_ids)
        result = service.send(:select_or_checkbox_field_demographics_data, participant_custom_field_values, custom_field_single_select)

        expect(result).to match({
          series: { 'a' => 2, 'b' => 1, '_blank' => 1 },
          reference_distribution: nil,
          options: {
            'a' => { 'title_multiloc' => { 'en' => 'Option A' }, 'ordering' => 0 },
            'b' => { 'title_multiloc' => { 'en' => 'Option B' }, 'ordering' => 1 }
          }
        })
      end

      it 'calculates demographics data correctly when reference distribution is present' do
        create(
          :categorical_distribution,
          custom_field: custom_field_single_select,
          population_counts: [480, 510]
        )

        participant_custom_field_values = service.send(:participants_custom_field_values, participations.values.flatten, participant_ids)
        result = service.send(:select_or_checkbox_field_demographics_data, participant_custom_field_values, custom_field_single_select)

        expect(result).to match({
          series: { 'a' => 2, 'b' => 1, '_blank' => 1 },
          reference_distribution: { 'a' => 480, 'b' => 510 },
          options: {
            'a' => { 'title_multiloc' => { 'en' => 'Option A' }, 'ordering' => 0 },
            'b' => { 'title_multiloc' => { 'en' => 'Option B' }, 'ordering' => 1 }
          }
        })
      end
    end

    context 'with multi-select field' do
      let!(:custom_field_multi_select) { create(:custom_field, resource_type: 'User', key: 'multi_select', input_type: 'multiselect', title_multiloc: { en: 'Select one' }) }
      let!(:option_a) { create(:custom_field_option, custom_field: custom_field_multi_select, key: 'a', title_multiloc: { en: 'Option A' }) }
      let!(:option_b) { create(:custom_field_option, custom_field: custom_field_multi_select, key: 'b', title_multiloc: { en: 'Option B' }) }

      let(:participation1) { create(:basket_participation, user_custom_field_values: { 'multi_select' => ['a'] }) }
      let(:participation2) { create(:basket_participation, user_custom_field_values: { 'multi_select' => %w[a b] }) }
      let(:participation3) { create(:basket_participation, user_custom_field_values: { 'multi_select' => ['b'] }) }
      let(:participation4) { create(:basket_participation, user_custom_field_values: {}) }

      # We currently do not support the creation of reference distributions for multiselect fields in the front-end,
      # nor would our existing back-end implementation make sense for multiselect fields.
      it 'calculates demographics data correctly' do
        participant_custom_field_values = service.send(:participants_custom_field_values, participations.values.flatten, participant_ids)
        result = service.send(:select_or_checkbox_field_demographics_data, participant_custom_field_values, custom_field_multi_select)

        expect(result).to match({
          series: { 'a' => 2, 'b' => 2, '_blank' => 1 },
          reference_distribution: nil,
          options: {
            'a' => { 'title_multiloc' => { 'en' => 'Option A' }, 'ordering' => 0 },
            'b' => { 'title_multiloc' => { 'en' => 'Option B' }, 'ordering' => 1 }
          }
        })
      end
    end

    context 'with checkbox field' do
      let!(:custom_field_checkbox) { create(:custom_field, resource_type: 'User', key: 'checkbox', input_type: 'checkbox', title_multiloc: { en: 'Check if you agree' }) }

      let(:participation1) { create(:basket_participation, user_custom_field_values: { 'checkbox' => false }) }
      let(:participation2) { create(:basket_participation, user_custom_field_values: { 'checkbox' => false }) }
      let(:participation3) { create(:basket_participation, user_custom_field_values: {}) }
      let(:participation4) { create(:basket_participation, user_custom_field_values: {}) }

      # We currently do not support the creation of reference distributions for checkbox fields in the front-end,
      # and the back-end currently only supports categorical distributions for select fields.
      it 'calculates demographics data correctly' do
        participant_custom_field_values = service.send(:participants_custom_field_values, participations.values.flatten, participant_ids)
        result = service.send(:select_or_checkbox_field_demographics_data, participant_custom_field_values, custom_field_checkbox)

        expect(result).to match({
          series: { true => 0, false => 2, '_blank' => 2 },
          reference_distribution: nil,
          options: nil
        })
      end
    end
  end

  # Documenting similar behaviour to that in Analytics::Queries::Participation
  # and Analytics::Queries::Visitors (as on 02-12-2025).
  # i.e. timeseries data simply excludes any date groups with zero counts, and
  # the FE is responsible for filling in gaps if needed.
  describe '#participants_and_visitors_chart_data' do
    it 'handles empty participations and visits data' do
      flattened_participations = []
      result = service.send(:participants_and_visitors_chart_data, flattened_participations, visits_service)

      expect(result).to eq({ resolution: 'day', timeseries: [] })
    end

    it 'handles empty participations with non-empty visits data' do
      flattened_participations = []

      # Setup 3 visits / 3 visitors
      create(:pageview, session: create(:session, monthly_user_hash: 'hash1'), created_at: 10.days.ago, project_id: phase.project.id)
      create(:pageview, session: create(:session, monthly_user_hash: 'hash2'), created_at: 9.days.ago, project_id: phase.project.id)
      create(:pageview, session: create(:session, monthly_user_hash: 'hash3'), created_at: 9.days.ago, project_id: phase.project.id)

      result = service.send(:participants_and_visitors_chart_data, flattened_participations, visits_service)

      expect(result).to eq({
        resolution: 'day',
        timeseries: [
          { date_group: 10.days.ago.beginning_of_day.to_date, visitors: 1, participants: 0 },
          { date_group: 9.days.ago.beginning_of_day.to_date, visitors: 2, participants: 0 }
        ]
      })
    end

    it 'handles non-empty participations with empty visits data' do
      user = create(:user)
      participation1 = create(:basket_participation, acted_at: 8.days.ago, user: user)
      participation2 = create(:basket_participation, acted_at: 7.days.ago, user: user)

      flattened_participations = [participation1, participation2]

      result = service.send(:participants_and_visitors_chart_data, flattened_participations, visits_service)

      expect(result).to eq({
        resolution: 'day',
        timeseries: [
          { date_group: 8.days.ago.beginning_of_day.to_date, visitors: 0, participants: 1 },
          { date_group: 7.days.ago.beginning_of_day.to_date, visitors: 0, participants: 1 }
        ]
      })
    end
  end

  describe '#chart_resolution' do
    it 'returns "day" for phases shorter than 4 weeks' do
      phase = create(:single_voting_phase, start_at: 20.days.ago, end_at: 1.day.ago)
      service = described_class.new(phase)

      expect(service.send(:chart_resolution)).to eq('day')
    end

    it 'returns "week" for phases between 4 weeks and 6 months' do
      phase = create(:single_voting_phase, start_at: 5.months.ago, end_at: 1.day.ago)
      service = described_class.new(phase)

      expect(service.send(:chart_resolution)).to eq('week')
    end

    it 'returns "month" for phases between 6 months and 24 months' do
      phase = create(:single_voting_phase, start_at: 12.months.ago, end_at: 1.day.ago)
      service = described_class.new(phase)

      expect(service.send(:chart_resolution)).to eq('month')
    end

    it 'uses current time for ongoing phases without end_at' do
      phase = create(:single_voting_phase, start_at: 10.days.ago, end_at: nil)
      service = described_class.new(phase)

      expect(service.send(:chart_resolution)).to eq('day')
    end
  end

  describe '#date_truncate' do
    it 'returns the same date for day resolution' do
      datetime = Time.new(2024, 6, 15, 14, 30, 0)
      expect(service.send(:date_truncate, datetime, 'day')).to eq(Date.new(2024, 6, 15))
    end

    it 'returns the beginning of week for week resolution' do
      datetime = Time.new(2024, 6, 15, 14, 30, 0) # Saturday
      expect(service.send(:date_truncate, datetime, 'week')).to eq(Date.new(2024, 6, 10)) # Monday
    end

    it 'returns the first day of month for month resolution' do
      datetime = Time.new(2024, 6, 15, 14, 30, 0)
      expect(service.send(:date_truncate, datetime, 'month')).to eq(Date.new(2024, 6, 1))
    end
  end

  describe '#phase_has_run_more_than_7_days?' do
    it 'returns false when phase duration is less than 7 days' do
      start_at = '2026-01-01'.in_time_zone
      end_at = start_at + 7.days - 1.second
      now = end_at + 1.day

      past_phase = create(:single_voting_phase, start_at:, end_at:)
      service = described_class.new(past_phase)

      travel_to(now) do
        expect(service.send(:phase_has_run_more_than_7_days?)).to be false
      end
    end

    it 'returns false when phase duration is 7 days but elapsed time is less than 7 days' do
      start_at = '2026-01-01'.in_time_zone
      end_at = start_at + 10.days
      now = start_at + 7.days - 1.second

      ongoing_phase = create(:single_voting_phase, start_at:, end_at:)
      service = described_class.new(ongoing_phase)

      travel_to(now) do
        expect(service.send(:phase_has_run_more_than_7_days?)).to be false
      end
    end

    it 'returns true when phase duration is 7 days and elapsed time is at least 7 days' do
      start_at = '2026-01-01'.in_time_zone
      end_at = now = start_at + 7.days

      phase = create(:single_voting_phase, start_at:, end_at:)
      service = described_class.new(phase)

      travel_to(now) do
        expect(service.send(:phase_has_run_more_than_7_days?)).to be true
      end
    end

    it 'returns true for ongoing phases without end_at when started more than 7 days ago' do
      phase = create(:single_voting_phase, start_at: 9.days.ago, end_at: nil)
      service = described_class.new(phase)
      expect(service.send(:phase_has_run_more_than_7_days?)).to be true
    end

    it 'returns false for ongoing phases without end_at when started less than 7 days ago' do
      phase = create(:single_voting_phase, start_at: 6.days.ago, end_at: nil)
      service = described_class.new(phase)
      expect(service.send(:phase_has_run_more_than_7_days?)).to be false
    end
  end

  describe '#percentage_change' do
    it 'calculates percentage change correctly' do
      expect(service.send(:percentage_change, 100, 150)).to eq(50.0)
      expect(service.send(:percentage_change, 200, 100)).to eq(-50.0)
      expect(service.send(:percentage_change, 50, 75)).to eq(50.0)
      expect(service.send(:percentage_change, 80, 60)).to eq(-25.0)
    end

    it "returns 'current_value_compared_with_zero' when old value is zero and new value is not zero" do
      expect(service.send(:percentage_change, 0, 100)).to eq('current_value_compared_with_zero')
    end

    it 'returns zero when there is no change' do
      expect(service.send(:percentage_change, 100, 100)).to eq(0.0)
    end

    it 'returns zero when both old and new values are zero' do
      expect(service.send(:percentage_change, 0, 0)).to eq(0.0)
    end

    it 'returns -100.0 when new value is zero' do
      expect(service.send(:percentage_change, 100, 0)).to eq(-100.0)
    end

    it 'returns null when phase less than 7 days old' do
      phase.update(start_at: 6.days.ago)

      expect(service.send(:percentage_change, 100, 150)).to be_nil
    end

    it 'rounds percentage change to one decimal place' do
      expect(service.send(:percentage_change, 3, 4)).to eq(33.3)
      expect(service.send(:percentage_change, 7, 5)).to eq(-28.6)
    end
  end

  describe '#participations_7_day_change' do
    it 'returns nil when phase has not run more than 14 days' do
      phase = create(:single_voting_phase, start_at: 10.days.ago, end_at: 5.days.ago)
      service = described_class.new(phase)
      participations = [create(:basket_participation, acted_at: 9.days.ago)]

      expect(service.send(:participations_7_day_change, participations)).to be_nil
    end

    it 'returns 0.0 when participations is empty' do
      expect(service.send(:participations_7_day_change, [])).to eq(0.0)
    end

    it 'calculates 7-day change correctly' do
      participations = [
        create(:basket_participation, acted_at: 10.days.ago, participant_id: 'user_1'),
        create(:basket_participation, acted_at: 9.days.ago, participant_id: 'user_2'),
        create(:basket_participation, acted_at: 5.days.ago, participant_id: 'user_1'),
        create(:basket_participation, acted_at: 4.days.ago, participant_id: 'user_3')
      ]

      # Participations count 7-days ago: 2
      # Participantions count now: 4
      expect(service.send(:participations_7_day_change, participations)).to eq(100.0)

      # Adding one more participation in the last 7 days
      participations << create(:basket_participation, acted_at: 3.days.ago, participant_id: 'user_4')

      # Participations count 7-days ago: 2
      # Participantions count now: 5
      expect(service.send(:participations_7_day_change, participations)).to eq(150.0)
    end
  end

  describe '#parse_user_custom_field_values' do
    let(:prefix) { UserFieldsInFormService.prefix }
    let(:key1_field) { create(:custom_field, key: 'key1') }
    let(:key2_field) { create(:custom_field, key: 'key2') }

    it 'preferentially merges the parsed item.custom_field_values if present' do
      item = create(:idea, custom_field_answers: [
        build(:custom_field_answer, key: "#{prefix}key1", custom_field: key1_field, value: 'value1'),
        build(:custom_field_answer, value: 'other_value')
      ])

      result = service.send(:parse_user_custom_field_values, item, nil)
      expect(result).to eq({ 'key1' => 'value1' })

      user = create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: key1_field, value: 'value2')])

      result = service.send(:parse_user_custom_field_values, item, user)
      expect(result).to eq({ 'key1' => 'value1' })
    end

    it 'merges user.custom_field_values not parsed from item.custom_field_values' do
      item = create(:idea, custom_field_answers: [
        build(:custom_field_answer, key: "#{prefix}key1", custom_field: key1_field, value: 'value1'),
        build(:custom_field_answer, value: 'other_value')
      ])
      user = create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: key2_field, value: 'value2')])

      result = service.send(:parse_user_custom_field_values, item, user)
      expect(result).to eq({ 'key1' => 'value1', 'key2' => 'value2' })
    end

    it 'avoids collisions with similar keys in idea custom_field_values' do
      user_field = create(:custom_field, key: 'key')
      item = create(:idea, custom_field_answers: [
        build(:custom_field_answer, key: "#{prefix}key", custom_field: user_field, value: 'value1'),
        build(:custom_field_answer, key: 'key', value: 'value2')
      ])
      user = create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: user_field, value: 'value3')])

      result = service.send(:parse_user_custom_field_values, item, user)
      expect(result).to eq({ 'key' => 'value1' })
    end

    it 'returns the user.custom_field_values if item.custom_field_values is not present' do
      item = create(:idea)
      user = create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: key2_field, value: 'value2')])

      result = service.send(:parse_user_custom_field_values, item, user)
      expect(result).to eq({ 'key2' => 'value2' })
    end

    it 'returns an empty hash if neither item nor user have custom_field_values' do
      item = create(:idea)
      user = create(:user)

      result = service.send(:parse_user_custom_field_values, item, user)
      expect(result).to eq({})
    end

    it 'excludes empty string values from item custom_field_values' do
      item = create(:idea, custom_field_answers: [
        build(:custom_field_answer, key: "#{prefix}domicile", custom_field: create(:custom_field, key: 'domicile'), value: ''),
        build(:custom_field_answer, key: "#{prefix}gender", custom_field: create(:custom_field, key: 'gender'), value: ''),
        build(:custom_field_answer, key: "#{prefix}postcode", custom_field: create(:custom_field, key: 'postcode'), value: '2324km')
      ])

      result = service.send(:parse_user_custom_field_values, item, nil)
      expect(result).to eq({ 'postcode' => '2324km' })
    end

    it 'excludes empty string values when merging item and user custom_field_values' do
      item = create(:idea, custom_field_answers: [
        build(:custom_field_answer, key: "#{prefix}key1", custom_field: key1_field, value: '')
      ])
      user = create(:user, custom_field_answers: [
        build(:custom_field_answer, custom_field: key1_field, value: 'value1'),
        build(:custom_field_answer, custom_field: key2_field, value: 'value2')
      ])

      result = service.send(:parse_user_custom_field_values, item, user)
      expect(result).to eq({ 'key2' => 'value2' })
    end

    it 'excludes whitespace-only string values from item custom_field_values' do
      item = create(:idea, custom_field_answers: [
        build(:custom_field_answer, key: "#{prefix}key1", custom_field: key1_field, value: '  '),
        build(:custom_field_answer, key: "#{prefix}key2", custom_field: key2_field, value: 'value2')
      ])

      result = service.send(:parse_user_custom_field_values, item, nil)
      expect(result).to eq({ 'key2' => 'value2' })
    end
  end
end
