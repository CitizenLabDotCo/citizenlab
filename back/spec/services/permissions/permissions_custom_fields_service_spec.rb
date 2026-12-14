# frozen_string_literal: true

require 'rails_helper'

describe Permissions::PermissionsCustomFieldsService do
  let(:service) { described_class.new }

  before do
    @domicile_field = create(:custom_field_domicile, enabled: true, required: true)
    @gender_field = create(:custom_field_gender, enabled: true, required: false)
    allow_test_id_methods
    AppConfiguration.instance.settings['id_config'] = { 'allowed' => true, 'enabled' => true, 'id_methods' => [{ name: 'fake_sso', enabled_for_verified_actions: true }] }
    AppConfiguration.instance.save!
  end

  describe '#replace_questions!' do
    let(:permission) { create(:permission, permitted_by: 'users', custom_fields_behavior: 'custom') }
    let(:admin) { create(:admin) }

    it 'removes omitted questions without changing the identity of retained rows' do
      retained = create(:permissions_custom_field, permission: permission, custom_field: @domicile_field, required: false)
      create(:permissions_custom_field, permission: permission, custom_field: @gender_field)
      permission.with_lock do
        service.replace_questions!(permission, [{ id: @domicile_field.id, required: true }], admin)
      end
      expect(permission.permissions_custom_fields.reload.pluck(:id, :required)).to eq [[retained.id, true]]
    end

    it 'preserves a stored question required by a smart group when it is omitted' do
      group = create(:smart_group, rules: [
        { ruleType: 'custom_field_select', customFieldId: @gender_field.id, predicate: 'is_empty' }
      ])
      permission.groups << group
      stored = create(:permissions_custom_field, permission: permission, custom_field: @gender_field, required: true)

      permission.with_lock { service.replace_questions!(permission, [], admin) }

      expect(stored.reload.required).to be true
      effective = service.fields_for_permission(permission.reload).sole
      expect([effective.custom_field_id, effective.lock, effective.required]).to eq [@gender_field.id, 'group', false]
    end

    it 'rejects duplicate fields before changing existing questions' do
      row = create(:permissions_custom_field, permission: permission, custom_field: @gender_field)
      question = { id: @domicile_field.id, required: true }
      expect { service.replace_questions!(permission, [question, question], admin) }.to raise_error(ApiError)
      expect(permission.permissions_custom_fields.reload).to contain_exactly(row)
    end
  end

  describe '#fields_for_permission' do
    context "custom_fields_behavior is 'global'" do
      it 'returns non-persisted default fields when permitted_by "users"' do
        permission = create(:permission, permitted_by: 'users', custom_fields_behavior: 'global')
        fields = service.fields_for_permission(permission)
        expect(fields.count).to eq 2
        expect(fields.map(&:persisted?)).to contain_exactly(false, false)
        expect(fields.pluck(:required)).to contain_exactly(true, false)
      end

      it 'returns non-persisted default fields when require_verification = true' do
        permission = create(:permission, permitted_by: 'users', require_verification: true, custom_fields_behavior: 'global')
        fields = service.fields_for_permission(permission)
        expect(fields.count).to eq 2
        expect(fields.map(&:persisted?)).to contain_exactly(false, false)
        expect(fields.pluck(:required)).to contain_exactly(false, true)
      end

      it 'returns no permissions fields when permitted_by "everyone" and they cannot be asked in the form' do
        phase = create(:native_survey_phase)
        permission = create(
          :permission,
          permission_scope: phase,
          permitted_by: 'everyone',
          custom_fields_behavior: 'global',
          user_data_collection: 'anonymous'
        )
        expect(service.fields_for_permission(permission)).to be_empty
      end

      it 'returns the platform fields when permitted_by "everyone" and user fields are allowed in survey form' do
        phase = create(:native_survey_phase)
        permission = create(
          :permission,
          permission_scope: phase,
          permitted_by: 'everyone',
          custom_fields_behavior: 'global',
          user_fields_in_form: true
        )
        fields = service.fields_for_permission(permission)
        expect(fields.map { |field| field.custom_field.code }).to eq %w[domicile gender]
      end

      context 'fields related to groups' do
        it 'automatically adds any fields requiring a value in a smart group as required after existing fields' do
          permission = create(:permission, permitted_by: 'users', custom_fields_behavior: 'global')
          custom_field = create(:custom_field_birthyear, enabled: false)
          group = create(:smart_group, rules: [
            { ruleType: 'custom_field_select', customFieldId: custom_field.id, predicate: 'is_one_of', value: ['a7212e05-2ff0-4c7f-89d3-dbfc7c049aa5'] }
          ])
          fields = service.fields_for_permission(permission)
          expect(fields.count).to eq 2
          permission.groups << group
          fields = service.fields_for_permission(permission)
          expect(fields.count).to eq 3
          expect(fields.last.custom_field_id).to eq custom_field.id
          expect(fields.last.lock).to eq 'group'
          expect(fields.last.required).to be true
        end

        it 'ignores smart groups with no custom field' do
          permission = create(:permission, permitted_by: 'users')
          group = create(:smart_group, rules: [
            { ruleType: 'email', predicate: 'ends_on', value: 'test.com' }
          ])

          fields = service.fields_for_permission(permission)
          expect(fields.count).to eq 2
          permission.groups << group
          fields = service.fields_for_permission(permission)
          expect(fields.count).to eq 2
        end

        it 'adds any fields used by a smart group where value should be empty as optional after existing fields' do
          permission = create(:permission, permitted_by: 'users', custom_fields_behavior: 'global')
          custom_field = create(:custom_field_birthyear, enabled: false)
          group = create(:smart_group, rules: [
            { ruleType: 'custom_field_select', customFieldId: custom_field.id, predicate: 'is_empty' }
          ])
          fields = service.fields_for_permission(permission)
          expect(fields.count).to eq 2
          permission.groups << group
          fields = service.fields_for_permission(permission)
          expect(fields.count).to eq 3
          expect(fields.last.custom_field_id).to eq custom_field.id
          expect(fields.last.lock).to eq 'group'
          expect(fields.last.required).to be false
        end

        describe '#extract_custom_field_ids_from_rules' do
          it 'successfully extracts custom field ids and whether required from rules' do
            groups = [
              create(:smart_group, rules: [
                { ruleType: 'custom_field_select', customFieldId: '19b2088c-bb8c-4f3c-812d-4a2faf594497', predicate: 'is_empty' },
                { ruleType: 'custom_field_select', customFieldId: '9b43081c-2ba1-432a-89fb-81cfa243cee7', predicate: 'is_one_of', value: ['a7212e05-2ff0-4c7f-89d3-dbfc7c049aa5'] },
                { ruleType: 'email', predicate: 'ends_on', value: 'test.com' }
              ]),
              create(:smart_group, rules: [
                { ruleType: 'custom_field_select', customFieldId: '8240f6b0-aca3-4151-a8ca-f68a028d0e83', predicate: 'is_one_of', value: ['a7212e05-2ff0-4c7f-89d3-dbfc7c049aa5'] }
              ]),
              create(:smart_group, rules: [
                { ruleType: 'custom_field_select', customFieldId: '2a982fca-e026-4173-9ddd-03a8082160dc', predicate: 'is_empty' }
              ])
            ]
            expect(service.send(:extract_custom_field_ids_from_rules, groups)).to contain_exactly({ id: '19b2088c-bb8c-4f3c-812d-4a2faf594497', required: false }, { id: '9b43081c-2ba1-432a-89fb-81cfa243cee7', required: true }, { id: '8240f6b0-aca3-4151-a8ca-f68a028d0e83', required: true }, { id: '2a982fca-e026-4173-9ddd-03a8082160dc', required: false })
          end
        end
      end
    end

    context "custom_fields_behavior is 'disabled'" do
      let(:permission) { create(:permission, permitted_by: 'users') }

      it 'returns no fields for every permitted_by' do
        %w[everyone users admins_moderators].each do |permitted_by|
          permission.update!(permitted_by: permitted_by, custom_fields_behavior: 'disabled')
          expect(service.fields_for_permission(permission)).to be_empty
        end
      end

      it 'returns no fields even when fields are persisted' do
        create(:permissions_custom_field, permission: permission, custom_field: create(:custom_field_birthyear))
        permission.update!(custom_fields_behavior: 'disabled')
        expect(service.fields_for_permission(permission)).to be_empty
      end
    end

    # Curating an action's own questions is the permissions_custom_fields feature; without it
    # the platform-wide questions are asked instead. See Permission#custom_fields_behavior.
    context "custom_fields_behavior is 'custom' without the permissions_custom_fields feature" do
      it 'returns the platform fields rather than the curated ones' do
        permission = create(:permission, permitted_by: 'users', custom_fields_behavior: 'custom')
        create(:permissions_custom_field, permission: permission, custom_field: create(:custom_field_birthyear, enabled: false))
        SettingsService.new.deactivate_feature!('permissions_custom_fields')

        fields = service.fields_for_permission(permission)
        expect(fields.map { |field| field.custom_field.code }).to eq %w[domicile gender]
        expect(fields.map(&:persisted?)).to all(be false)
      end

      it 'serves the curated ones again once the feature returns' do
        permission = create(:permission, permitted_by: 'users', custom_fields_behavior: 'custom')
        curated_field = create(:permissions_custom_field, permission: permission, custom_field: create(:custom_field_birthyear))
        SettingsService.new.deactivate_feature!('permissions_custom_fields')
        SettingsService.new.activate_feature!('permissions_custom_fields')

        expect(service.fields_for_permission(permission)).to eq [curated_field]
      end
    end

    context "custom_fields_behavior is 'custom'" do
      let(:permission) { create(:permission, permitted_by: 'users') }

      it 'returns persisted fields for every permitted_by that is asked questions' do
        domicile_field = create(:permissions_custom_field, permission: permission, custom_field: create(:custom_field_birthyear))
        %w[everyone users].each do |permitted_by|
          permission.update!(permitted_by: permitted_by, custom_fields_behavior: 'custom')
          fields = service.fields_for_permission(permission)
          expect(fields.count).to eq 1
          expect(fields.first.persisted?).to be true
          expect(fields.first).to eq domicile_field
        end
      end

      it 'returns persisted fields when permitted_by "everyone" and user fields are allowed in survey form' do
        domicile_field = create(:permissions_custom_field, permission: permission, custom_field: create(:custom_field_birthyear))
        phase = create(:native_survey_phase)
        permission.update!(
          permitted_by: 'everyone',
          permission_scope: phase,
          custom_fields_behavior: 'custom',
          user_fields_in_form: true
        )
        fields = service.fields_for_permission(permission)
        expect(fields.count).to eq 1
        expect(fields.first.persisted?).to be true
        expect(fields.first).to eq domicile_field
      end

      context 'fields related to groups' do
        it 'automatically adds any fields used in a group to the end' do
          permission = create(:permission, permitted_by: 'users', custom_fields_behavior: 'custom')
          create(:permissions_custom_field, permission: permission, custom_field: create(:custom_field_birthyear))
          group_custom_field = create(:custom_field, enabled: false)
          group = create(:smart_group, rules: [
            { ruleType: 'custom_field_select', customFieldId: group_custom_field.id, predicate: 'is_empty' }
          ])
          fields = service.fields_for_permission(permission)
          expect(fields.count).to eq 1
          permission.groups << group
          fields = service.fields_for_permission(permission)
          expect(fields.count).to eq 2
          expect(fields.first.persisted?).to be true
          expect(fields.first.lock).to be_nil
          expect(fields.last.custom_field_id).to eq group_custom_field.id
          expect(fields.last.persisted?).to be false
          expect(fields.last.required).to be false
          expect(fields.last.lock).to eq 'group'
        end

        it 'updates existing fields if used in a group' do
          permission = create(:permission, permitted_by: 'users', custom_fields_behavior: 'custom')
          create(:permissions_custom_field, permission: permission, custom_field: @domicile_field, required: true, ordering: 0)
          create(:permissions_custom_field, permission: permission, custom_field: @gender_field, required: false, ordering: 1)
          fields = service.fields_for_permission(permission)
          gender_field = fields.last
          gender_field.update!(required: false)
          expect(gender_field.custom_field.code).to eq 'gender'
          expect(gender_field.required).to be false

          group = create(:smart_group, rules: [
            { ruleType: 'custom_field_select', customFieldId: gender_field.custom_field_id, predicate: 'is_one_of', value: ['b167e8b7-efd6-4948-a182-69749fbbd6f3'] }
          ])
          permission.groups << group
          fields = service.fields_for_permission(permission)
          expect(fields.last.id).to eq gender_field.id
          expect(fields.last.custom_field.code).to eq 'gender'
          expect(fields.last.required).to be true
        end
      end
    end

    context 'verification' do
      before do
        @gender_field.update!(enabled: false, required: false)
        @domicile_field.update!(enabled: true, required: false)
      end

      context 'when permission does not have require_verification=true and there are no groups' do
        let(:permission) { create(:permission, permitted_by: 'users') }

        it 'returns default fields without those linked to verification' do
          fields = service.fields_for_permission(permission, return_hidden: true)
          expect(fields.pluck(:ordering)).to eq [0]
          expect(fields.pluck(:required)).to eq [false]
          expect(fields.filter_map { |f| f.custom_field&.code }).to eq %w[domicile]
        end
      end

      context 'when permission has require_verification=true' do
        it 'adds additional fields linked to verification method' do
          permission = create(:permission, permitted_by: 'users', require_verification: true)
          fields = service.fields_for_permission(permission, return_hidden: true)
          expect(fields.pluck(:ordering)).to eq [0, 1]
          expect(fields.pluck(:lock)).to eq ['verification', nil]
          expect(fields.pluck(:required)).to eq [true, false]
          expect(fields.filter_map { |f| f.custom_field&.code }).to eq %w[gender domicile]
        end

        it 'sets the field to required and reorders if the permissions_custom_field is already there but not required' do
          @gender_field.update!(enabled: true)

          # check initial state
          permission = create(:permission, permitted_by: 'users')
          fields = service.fields_for_permission(permission, return_hidden: true)
          expect(fields.pluck(:ordering)).to eq [0, 1]
          expect(fields.pluck(:lock)).to eq [nil, nil]
          expect(fields.pluck(:required)).to eq [false, false]
          expect(fields.filter_map { |f| f.custom_field&.code }).to eq %w[domicile gender]

          # check has changed after updating to verified permitted_by
          permission.update!(require_verification: true)
          fields = service.fields_for_permission(permission, return_hidden: true)
          expect(fields.pluck(:ordering)).to eq [0, 1]
          expect(fields.pluck(:lock)).to eq ['verification', nil]
          expect(fields.pluck(:required)).to eq [true, false]
          expect(fields.filter_map { |f| f.custom_field&.code }).to eq %w[gender domicile]
        end

        it 'sets the value of lock to "verification" and reorders for fields already added and locked by groups' do
          permission = create(:permission, permitted_by: 'users')
          group = create(:smart_group, rules: [
            { ruleType: 'custom_field_select', customFieldId: @gender_field.id, predicate: 'is_one_of', value: ['a7212e05-2ff0-4c7f-89d3-dbfc7c049aa5'] }
          ])
          permission.groups << group

          # check initial state
          fields = service.fields_for_permission(permission, return_hidden: true)
          expect(fields.pluck(:ordering)).to eq [0, 1]
          expect(fields.pluck(:lock)).to eq [nil, 'group']
          expect(fields.pluck(:required)).to eq [false, true]
          expect(fields.filter_map { |f| f.custom_field&.code }).to eq %w[domicile gender]

          # check has changed after updating to require_verification
          permission.update!(require_verification: true)
          fields = service.fields_for_permission(permission, return_hidden: true)
          expect(fields.pluck(:ordering)).to eq [0, 1]
          expect(fields.pluck(:lock)).to eq ['verification', nil]
          expect(fields.pluck(:required)).to eq [true, false]
          expect(fields.filter_map { |f| f.custom_field&.code }).to eq %w[gender domicile]
        end
      end
    end
  end

  # custom_fields_behavior decides which questions are asked; permitted_by only
  # comes into it in these two ways.
  describe 'how permitted_by affects the questions' do
    # Unlike 'everyone', where an anonymous survey has no way to ask them.
    it 'lets user_data_collection be anonymous without gating the questions when participants register' do
      permission = create(
        :permission,
        permission_scope: create(:native_survey_phase),
        permitted_by: 'users',
        custom_fields_behavior: 'global',
        user_data_collection: 'anonymous'
      )

      fields = service.fields_for_permission(permission)
      expect(fields.map { |field| field.custom_field.code }).to eq %w[domicile gender]
    end
  end
end
