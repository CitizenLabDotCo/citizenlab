# frozen_string_literal: true

require 'rails_helper'

describe IdeaCustomFieldsService do
  let(:project) { create(:single_phase_ideation_project) }
  let(:service) { described_class.new custom_form }
  let(:custom_form) { create(:custom_form, :with_default_fields, participation_context: project) }

  context 'without persisted fields' do
    let(:custom_form) { create(:custom_form, participation_context: project) }

    describe 'all_fields' do
      it 'outputs valid custom fields' do
        expect(service.all_fields).to all(be_valid)
      end

      it 'returns the built-in fields' do
        output = service.all_fields
        expect(output.filter_map(&:code)).to eq %w[
          title_page
          title_multiloc
          body_page
          body_multiloc
          uploads_page
          idea_images_attributes
          idea_files_attributes
          details_page
          topic_ids
          location_description
          proposed_budget
        ]
      end
    end

    describe 'submittable_fields' do
      it 'excludes disabled fields and pages' do
        output = service.submittable_fields
        expect(output.map(&:code)).to eq %w[
          title_multiloc
          body_multiloc
          idea_images_attributes
          idea_files_attributes
          topic_ids
          location_description
        ]
      end
    end

    describe 'enabled_fields' do
      it 'excludes disabled fields' do
        output = service.enabled_fields
        expect(output.filter_map(&:code)).to eq %w[
          title_page
          title_multiloc
          body_page
          body_multiloc
          uploads_page
          idea_images_attributes
          idea_files_attributes
          details_page
          topic_ids
          location_description
        ]
      end
    end

    describe 'survey_results_fields' do
      context 'commmunity monitor survey' do
        let(:custom_form) do
          phase = create(:community_monitor_survey_phase, with_permissions: true)
          phase.pmethod.create_default_form!
          phase.custom_form.custom_fields[2].update!(question_category: 'governance_and_trust')
          phase.custom_form.custom_fields[3].update!(question_category: nil)
          phase.custom_form
        end

        it 'returns fields structured as per the survey form' do
          output = service.survey_results_fields
          expect(output.pluck(:input_type)).to eq %w[
            page sentiment_linear_scale sentiment_linear_scale sentiment_linear_scale sentiment_linear_scale sentiment_linear_scale
            page sentiment_linear_scale sentiment_linear_scale sentiment_linear_scale
            page sentiment_linear_scale sentiment_linear_scale sentiment_linear_scale
            page
          ]
          expect(output.pluck(:key)).to eq %w[
            page_quality_of_life place_to_live sense_of_safety access_to_parks affordable_housing employment_opportunities
            page_service_delivery quality_of_services overall_value cleanliness_and_maintenance
            page_governance_and_trust trust_in_government responsiveness_of_officials transparency_of_money_spent
            form_end
          ]
        end

        it 'returns fields with categories as pages' do
          output = service.survey_results_fields(structure_by_category: true)
          expect(output.pluck(:input_type)).to eq %w[
            page sentiment_linear_scale sentiment_linear_scale sentiment_linear_scale
            page sentiment_linear_scale sentiment_linear_scale sentiment_linear_scale
            page sentiment_linear_scale sentiment_linear_scale sentiment_linear_scale sentiment_linear_scale
            page sentiment_linear_scale
          ]
          expect(output.pluck(:key)).to eq %w[
            category_quality_of_life place_to_live affordable_housing employment_opportunities
            category_service_delivery quality_of_services overall_value cleanliness_and_maintenance
            category_governance_and_trust sense_of_safety trust_in_government responsiveness_of_officials transparency_of_money_spent
            category_other access_to_parks
          ]
        end
      end
    end
  end

  context 'with persisted fields' do
    let!(:extra_field1) { create(:custom_field, resource: custom_form, key: 'extra_field1', enabled: true) }
    let!(:extra_field2) { create(:custom_field, resource: custom_form, key: 'extra_field2', enabled: false) }

    describe 'all_fields' do
      it 'outputs valid custom fields' do
        expect(service.all_fields).to all(be_valid)
      end

      it 'returns persisted fields' do
        topic_field = custom_form.custom_fields.find_by(code: 'topic_ids')
        topic_field.update!(enabled: false)
        custom_form.custom_fields.find_by(code: 'location_description').destroy!

        output = service.all_fields
        expect(output).to include extra_field1
        expect(output).to include extra_field2
        expect(output).to include topic_field
        expect(output.map(&:code)).to eq [
          'title_page',
          'title_multiloc',
          'body_page',
          'body_multiloc',
          'uploads_page',
          'idea_images_attributes',
          'idea_files_attributes',
          'details_page',
          'topic_ids',
          'proposed_budget',
          nil,
          nil,
          nil
        ]
      end
    end

    describe 'submittable_fields' do
      it 'excludes disabled fields and pages' do
        topic_field = custom_form.custom_fields.find_by(code: 'topic_ids')
        topic_field.update!(enabled: false)
        custom_form.custom_fields.find_by(code: 'location_description').destroy!

        output = service.submittable_fields
        expect(output.map(&:code)).to eq [
          'title_multiloc',
          'body_multiloc',
          'idea_images_attributes',
          'idea_files_attributes',
          nil
        ]
      end
    end

    describe 'enabled_fields' do
      it 'excludes disabled fields' do
        topic_field = custom_form.custom_fields.find_by(code: 'topic_ids')
        topic_field.update!(enabled: false)
        custom_form.custom_fields.find_by(code: 'location_description').destroy!

        output = service.enabled_fields
        expect(output).to include extra_field1
        expect(output).not_to include extra_field2
        expect(output).not_to include topic_field
        expect(output.map(&:code)).to eq [
          'title_page',
          'title_multiloc',
          'body_page',
          'body_multiloc',
          'uploads_page',
          'idea_images_attributes',
          'idea_files_attributes',
          'details_page',
          nil,
          nil
        ]
      end
    end
  end

  context 'copying fields' do
    describe '#duplicate_all_fields' do
      let(:project) { create(:single_phase_native_survey_project) }
      let(:custom_form) { create(:custom_form, participation_context: project) }

      it 'creates non-persisted duplicates of all fields' do
        page1 = create(:custom_field_page, resource: custom_form)
        select_field = create(:custom_field_select, resource: custom_form)
        select_option = create(:custom_field_option, custom_field: select_field)
        page2 = create(:custom_field_page, resource: custom_form)
        text_field = create(:custom_field_text, resource: custom_form)
        matrix_field = create(:custom_field_matrix_linear_scale, resource: custom_form)
        page3 = create(:custom_field_page, resource: custom_form)
        multi_select_field = create(:custom_field_multiselect, resource: custom_form)
        _multi_select_option = create(:custom_field_option, custom_field: multi_select_field)
        map_field = create(:custom_field_point, resource: custom_form, map_config: create(:map_config))
        map_field_no_config = create(:custom_field_point, resource: custom_form)
        store_field_logic(page1, { 'jumps' => [
          jump(select_field, :one_of, [select_option.id], goto: page3),
          jump(select_field, :absent, goto: page3)
        ] })
        store_field_logic(page2, { 'next' => page3.id })

        expect(CustomField.count).to eq 9
        expect(CustomMaps::MapConfig.count).to eq 1

        fields = service.duplicate_all_fields

        expect(CustomField.count).to eq 9
        expect(CustomMaps::MapConfig.count).to eq 2
        expect(fields.count).to eq 9

        # page 1
        expect(fields[0].id).not_to eq page1.id
        expect(fields[0].logic).to eq({ 'jumps' => [
          jump(fields[1], :one_of, [fields[1].options[0].id], goto: fields[5]),
          jump(fields[1], :absent, goto: fields[5])
        ] })

        # select field
        expect(fields[1].id).not_to eq select_field.id
        expect(fields[1].options[0].id).not_to eq select_field.options[0].id

        # page 2
        expect(fields[2].id).not_to eq page2.id
        expect(fields[2].logic).to eq({ 'next' => fields[5].id })

        # text field
        expect(fields[3].id).not_to eq text_field.id

        # matrix field
        expect(fields[4].id).not_to eq matrix_field.id
        expect(fields[4].matrix_statements[0].id).not_to eq matrix_field.matrix_statements[0].id
        expect(fields[4].matrix_statements.map(&:key)).to eq matrix_field.matrix_statements.map(&:key)

        # page 3
        expect(fields[5].id).not_to eq page3.id

        # multi select field
        expect(fields[6].id).not_to eq multi_select_field.id
        expect(fields[6].options[0].id).not_to eq multi_select_field.options[0].id

        # map field - duplicates map config
        expect(fields[7].id).not_to eq map_field.id
        expect(fields[7].map_config.id).not_to eq map_field.map_config.id

        # map field 2 - has no map config
        expect(fields[8].id).not_to eq map_field_no_config.id
        expect(fields[8].map_config).to be_nil
      end
    end
  end

  context 'survey form with user fields' do
    describe 'enabled_fields' do
      let!(:custom_form) { create(:custom_form, participation_context: form_context) }

      # Survey fields
      let!(:page_field) { create(:custom_field_page, resource: custom_form, key: 'page1') }
      let!(:text_field) { create(:custom_field_text, resource: custom_form, key: 'text_field') }
      let!(:end_page_field) { create(:custom_field_page, resource: custom_form, key: 'form_end') }

      # Define some user fields
      let!(:user_field_gender) { create(:custom_field_gender) }
      let!(:user_field_birthyear) { create(:custom_field_birthyear) }

      context 'when phase is a native survey phase' do
        let(:form_context) do
          phase = create(:native_survey_phase, with_permissions: true)
          phase.permissions.find_by(action: 'posting_idea').update!(user_fields_in_form: true)
          phase
        end

        it 'returns form fields with an additional page of demographics' do
          output = service.enabled_fields
          expect(output.pluck(:key)).to eq %w[
            page1
            text_field
            user_page
            u_gender
            u_birthyear
            form_end
          ]
        end
      end

      context 'when phase is an ideation phase' do
        let(:form_context) { create(:project) }

        it 'returns only idea fields' do
          output = service.enabled_fields
          expect(output.pluck(:key)).to eq %w[
            page1
            text_field
            form_end
          ]
        end
      end
    end
  end

  describe '#duplicate_all_fields' do
    let(:survey_project) { create(:single_phase_native_survey_project) }
    let(:custom_form) { create(:custom_form, participation_context: survey_project.phases.first) }

    it 'creates non-persisted duplicates of all fields' do
      page1 = create(:custom_field_page, resource: custom_form)
      select_field = create(:custom_field_select, resource: custom_form)
      select_option = create(:custom_field_option, custom_field: select_field)
      page2 = create(:custom_field_page, resource: custom_form)
      text_field = create(:custom_field_text, resource: custom_form)
      matrix_field = create(:custom_field_matrix_linear_scale, resource: custom_form)
      page3 = create(:custom_field_page, resource: custom_form)
      multi_select_field = create(:custom_field_multiselect, resource: custom_form)
      _multi_select_option = create(:custom_field_option, custom_field: multi_select_field)
      map_field = create(:custom_field_point, resource: custom_form, map_config: create(:map_config))
      map_field_no_config = create(:custom_field_point, resource: custom_form)
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [select_option.id], goto: page3)] })
      store_field_logic(page2, { 'next' => page3.id })
      statement_condition = { 'field' => matrix_field.id, 'statement' => matrix_field.matrix_statements[1].id, 'op' => 'present' }
      store_field_logic(page3, { 'display' => { 'all' => [statement_condition] } })

      expect(CustomField.count).to eq 9
      expect(CustomMaps::MapConfig.count).to eq 1

      fields = service.duplicate_all_fields

      expect(CustomField.count).to eq 9
      expect(CustomMaps::MapConfig.count).to eq 2
      expect(fields.count).to eq 9

      # page 1
      expect(fields[0].id).not_to eq page1.id
      expect(fields[0].logic).to eq({ 'jumps' => [jump(fields[1], :one_of, [fields[1].options[0].id], goto: fields[5])] })

      # select field
      expect(fields[1].id).not_to eq select_field.id
      expect(fields[1].options[0].id).not_to eq select_field.options[0].id

      # page 2
      expect(fields[2].id).not_to eq page2.id
      expect(fields[2].logic).to eq({ 'next' => fields[5].id })

      # text field
      expect(fields[3].id).not_to eq text_field.id

      # matrix field
      expect(fields[4].id).not_to eq matrix_field.id
      expect(fields[4].matrix_statements[0].id).not_to eq matrix_field.matrix_statements[0].id
      expect(fields[4].matrix_statements.map(&:key)).to eq matrix_field.matrix_statements.map(&:key)

      # page 3
      expect(fields[5].id).not_to eq page3.id
      expect(fields[5].logic).to eq({ 'display' => { 'all' => [statement_condition.merge('field' => fields[4].id, 'statement' => fields[4].matrix_statements[1].id)] } })

      # multi select field
      expect(fields[6].id).not_to eq multi_select_field.id
      expect(fields[6].options[0].id).not_to eq multi_select_field.options[0].id

      # map field - duplicates map config
      expect(fields[7].id).not_to eq map_field.id
      expect(fields[7].map_config.id).not_to eq map_field.map_config.id

      # map field 2 - has no map config
      expect(fields[8].id).not_to eq map_field_no_config.id
      expect(fields[8].map_config).to be_nil
    end

    it 'turns a point field into a multipoint field limited to one location' do
      create(:custom_field_page, resource: custom_form)
      point_field = create(:custom_field_point, resource: custom_form, required: true, map_config: create(:map_config))

      fields = service.duplicate_all_fields

      expect(fields[1]).to have_attributes(
        input_type: 'multipoint',
        select_count_enabled: true,
        maximum_select_count: 1,
        minimum_select_count: nil,
        title_multiloc: point_field.title_multiloc,
        required: true
      )
      expect(fields[1].supports_select_count?).to be true
      expect(fields[1].map_config.id).not_to eq point_field.map_config.id
      expect(point_field.reload.input_type).to eq 'point'
    end

    it 'keeps the values of copied scale jumps and the jumps on any other answer' do
      page1 = create(:custom_field_page, resource: custom_form)
      scale_field = create(:custom_field_linear_scale, resource: custom_form, maximum: 5)
      page2 = create(:custom_field_page, resource: custom_form)
      store_field_logic(page1, { 'jumps' => [
        jump(scale_field, :one_of, [2], goto: page2),
        jump(scale_field, :present, goto: page2),
        jump(scale_field, :absent, goto: page2)
      ] })

      fields = service.duplicate_all_fields

      expect(fields[0].logic).to eq({ 'jumps' => [
        jump(fields[1], :one_of, [2], goto: fields[2]),
        jump(fields[1], :present, goto: fields[2]),
        jump(fields[1], :absent, goto: fields[2])
      ] })
      expect(page1.reload.logic['jumps'].first['when']['all'].sole['value']).to eq [2]
    end

    it 'keeps jumps to the end' do
      page1 = create(:custom_field_page, resource: custom_form)
      select_field = create(:custom_field_select, :with_options, resource: custom_form)
      create(:custom_field_form_end_page, resource: custom_form)
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [select_field.options.first.id], goto: 'end')], 'next' => 'end' })

      fields = service.duplicate_all_fields

      expect(fields[0].logic).to eq({ 'jumps' => [jump(fields[1], :one_of, [fields[1].options.first.id], goto: 'end')], 'next' => 'end' })
    end

    it 'points the display conditions of questions and pages at the copies' do
      page1 = create(:custom_field_page, resource: custom_form)
      select_field = create(:custom_field_select, :with_options, resource: custom_form)
      multiselect_field = create(:custom_field_multiselect, :with_options, resource: custom_form)
      text_field = create(:custom_field_text, resource: custom_form)
      page2 = create(:custom_field_page, resource: custom_form)
      store_logic(custom_form, {
        text_field.id => { 'display' => { 'any' => [
          { 'field' => select_field.id, 'op' => 'one_of', 'value' => [select_field.options.last.id] },
          { 'field' => multiselect_field.id, 'op' => 'contains_any', 'value' => [multiselect_field.options.first.id] }
        ] } },
        page2.id => { 'display' => { 'all' => [{ 'field' => select_field.id, 'op' => 'present' }] } }
      })

      fields = service.duplicate_all_fields

      expect(fields.map(&:id)).not_to include(page1.id, select_field.id, multiselect_field.id, text_field.id, page2.id)
      expect(fields[3].logic).to eq({ 'display' => { 'any' => [
        { 'field' => fields[1].id, 'op' => 'one_of', 'value' => [fields[1].options.last.id] },
        { 'field' => fields[2].id, 'op' => 'contains_any', 'value' => [fields[2].options.first.id] }
      ] } })
      expect(fields[4].logic).to eq({ 'display' => { 'all' => [{ 'field' => fields[1].id, 'op' => 'present' }] } })
    end

    describe 'remove_ignored_update_params' do
      it 'removes code and input_type from params for updating' do
        params = {
          code: 'title_multiloc',
          input_type: 'text_multiloc',
          required: true
        }
        expect(service.remove_ignored_update_params(params)).to match({ required: true })
      end
    end
  end

  describe '#unanswered_required_fields_on_import' do
    let(:survey_project) { create(:single_phase_native_survey_project) }
    let(:phase) { survey_project.phases.first }
    let(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page) { create(:custom_field_page, resource: custom_form) }
    let!(:required_field) { create(:custom_field_select, :with_options, resource: custom_form, key: 'required_select', required: true) }
    let!(:optional_field) { create(:custom_field_text, resource: custom_form, required: false) }
    let!(:page2) { create(:custom_field_page, resource: custom_form) }
    let!(:required_text) { create(:custom_field_text, resource: custom_form, key: 'required_text', required: true) }
    let!(:form_end) { create(:custom_field_form_end_page, resource: custom_form) }
    let(:idea) { Idea.new }

    def answer(key, value)
      idea.custom_field_answers.build(key: key, value: value)
    end

    it 'returns the unanswered required questions when the form has no logic' do
      expect(service.unanswered_required_fields_on_import(idea)).to eq [required_field, required_text]
    end

    it 'returns nothing when every required question is answered' do
      answer('required_select', required_field.options.first.key)
      answer('required_text', 'text')

      expect(service.unanswered_required_fields_on_import(idea)).to eq []
    end

    it 'leaves out the required questions on a page that the answers skip' do
      store_field_logic(page, { 'jumps' => [jump(required_field, :one_of, [required_field.options.first.id], goto: 'end')] })
      answer('required_select', required_field.options.first.key)

      expect(service.unanswered_required_fields_on_import(idea)).to eq []
    end

    it 'still checks the required questions on the path when the form has logic' do
      store_field_logic(page, { 'jumps' => [jump(required_field, :one_of, [required_field.options.first.id], goto: 'end')] })
      answer('required_select', required_field.options.second.key)

      expect(service.unanswered_required_fields_on_import(idea)).to eq [required_text]
    end

    it 'still checks the required questions when only a disabled field has logic' do
      disabled_select = create(:custom_field_select, :with_options, resource: custom_form, enabled: false)
      disabled_select.insert_at(1)
      store_field_logic(page, { 'jumps' => [jump(disabled_select, :one_of, [disabled_select.options.first.id], goto: 'end')] })

      expect(service.unanswered_required_fields_on_import(idea)).to eq [required_field, required_text]
    end
  end
end
