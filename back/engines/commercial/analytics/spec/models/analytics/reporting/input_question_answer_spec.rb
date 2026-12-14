# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analytics::Reporting::InputQuestionAnswer do
  describe 'survey answers (form on the creation phase)' do
    let(:project) { create(:single_phase_native_survey_project) }
    let(:form) { create(:custom_form, participation_context: project.phases.first) }
    let!(:select_question) { create(:custom_field_select, :with_options, resource: form) }
    let!(:scale_question) { create(:custom_field_linear_scale, resource: form) }
    let!(:multiselect_question) { create(:custom_field_multiselect, :with_options, resource: form) }

    let(:response) do
      create(:idea_status_proposed)
      create(:native_survey_response, project: project).tap do |response|
        create(:custom_field_answer, answerable: response, custom_field: select_question, value: 'option1')
        create(:custom_field_answer, answerable: response, custom_field: scale_question, value: 4)
        create(:custom_field_answer, answerable: response, custom_field: multiselect_question, value: %w[option1 option2])
      end
    end

    it 'explodes the answers with the right value column per question type' do
      rows = described_class.where(input_id: response.id)

      select_row = rows.find_by!(question_id: select_question.id)
      expect(select_row.value_text).to eq 'option1'
      expect(select_row.value_numeric).to be_nil
      expect(select_row.question_label).to eq 'Member of councils?'

      scale_row = rows.find_by!(question_id: scale_question.id)
      expect(scale_row.value_text).to be_nil
      expect(scale_row.value_numeric).to eq 4

      expect(rows.where(question_id: multiselect_question.id).pluck(:value_text))
        .to match_array %w[option1 option2]
    end

    it 'labels single-select answers with the option title' do
      select_question.options.find_by!(key: 'option1').update!(title_multiloc: { 'en' => 'Yes' })
      row = described_class.find_by!(input_id: response.id, question_id: select_question.id)

      expect(row.value_label).to eq 'Yes'
    end

    it 'labels multi-select answers with the option title' do
      multiselect_question.options.find_by!(key: 'option2').update!(title_multiloc: { 'en' => 'Cycling' })
      row = described_class.find_by!(input_id: response.id, question_id: multiselect_question.id, value_text: 'option2')

      expect(row.value_label).to eq 'Cycling'
    end

    it 'labels relabelled options with the current title, not the key' do
      option = create(:custom_field_option, custom_field: select_question, key: 'no_opinion_540', title_multiloc: { 'en' => 'No opinion' })
      option.update!(title_multiloc: { 'en' => 'Less than the proposed amount' })
      create(:idea_status_proposed)
      relabelled_response = create(:native_survey_response, project: project)
      create(:custom_field_answer, answerable: relabelled_response, custom_field: select_question, value: 'no_opinion_540')
      row = described_class.find_by!(input_id: relabelled_response.id)

      expect(row.value_text).to eq 'no_opinion_540'
      expect(row.value_label).to eq 'Less than the proposed amount'
    end

    describe 'linear scale point labels' do
      where(:value, :label) do
        [
          [4, 'Agree'],
          [3, nil]
        ]
      end

      with_them do
        it 'labels the chosen point, or NULL when that point has no label' do
          scale_question.update!(linear_scale_label_3_multiloc: {})
          create(:idea_status_proposed)
          scale_response = create(:native_survey_response, project: project)
          create(:custom_field_answer, answerable: scale_response, custom_field: scale_question, value: value)

          expect(described_class.find_by!(input_id: scale_response.id).value_label).to eq label
        end
      end
    end

    it 'has no question_category outside the community monitor, as CustomField#question_category' do
      row = described_class.find_by!(input_id: response.id, question_id: scale_question.id)

      expect(row.question_category).to be_nil
      expect(scale_question.reload.question_category).to be_nil
    end

    it 'has no rows for skipped questions' do
      create(:idea_status_proposed)
      empty_response = create(:native_survey_response, project: project)

      expect(described_class.where(input_id: empty_response.id)).to be_empty
    end
  end

  describe 'community monitor answers' do
    let(:project) { create(:community_monitor_project) }
    let(:form) { create(:custom_form, participation_context: project.phases.first) }

    it 'gives the same question category as CustomField#question_category' do
      categorised = create(:custom_field_sentiment_linear_scale, resource: form, question_category: 'governance_and_trust')
      uncategorised = create(:custom_field_sentiment_linear_scale, resource: form)
      create(:idea_status_proposed)
      response = create(:native_survey_response, project: project)
      create(:custom_field_answer, answerable: response, custom_field: categorised, value: 2)
      create(:custom_field_answer, answerable: response, custom_field: uncategorised, value: 5)
      view_categories = described_class.where(input_id: response.id).pluck(:question_id, :question_category).to_h
      custom_field_categories = [categorised, uncategorised].to_h { |question| [question.id, question.reload.question_category] }

      expect(view_categories).to eq custom_field_categories
    end

    # The view sets question_category only for community monitor survey
    # questions. It names that method directly because the database can't run
    # the Ruby check supports_custom_field_categories?. If another method starts
    # supporting categories, this fails: add that method to the view too.
    it 'categorises only the participation methods that support categories' do
      supporting = ParticipationMethod::Base.all_methods
        .select { |method| method.new(Phase.new).supports_custom_field_categories? }
        .map(&:method_str)

      expect(supporting).to eq ['community_monitor_survey']
    end

    it 'documents every question category' do
      description = described_class.field_descriptions['question_category']

      expect(CustomField::QUESTION_CATEGORIES).to all(satisfy { |category| description.include?("'#{category}'") })
    end
  end

  describe 'idea form answers (form on the project)' do
    it 'exposes extra idea-form answers' do
      project = create(:single_phase_ideation_project)
      form = create(:custom_form, participation_context: project)
      question = create(:custom_field, resource: form, input_type: 'text')
      idea = create(:idea, project: project)
      create(:custom_field_answer, answerable: idea, custom_field: question, value: 'By bicycle')
      row = described_class.find_by!(input_id: idea.id)

      expect(row.question_id).to eq question.id
      expect(row.value_text).to eq 'By bicycle'
    end
  end

  describe 'structurally complex question types' do
    let(:project) { create(:single_phase_native_survey_project) }
    let(:form) { create(:custom_form, participation_context: project.phases.first) }
    let(:response) do
      create(:idea_status_proposed)
      create(:native_survey_response, project: project)
    end

    it 'explodes ranking answers into one row per option, with its rank and title' do
      ranking = create(:custom_field_ranking, :with_options, resource: form)
      create(:custom_field_answer, answerable: response, custom_field: ranking, value: %w[by_bike by_train])
      rows = described_class.where(input_id: response.id).order(:value_numeric)

      expect(rows.pluck(:value_text, :value_numeric, :value_label))
        .to eq [['by_bike', 1, 'By bike'], ['by_train', 2, 'By train']]
    end

    it 'gives the same average ranks as the survey results page' do
      ranking = create(:custom_field_ranking, :with_options, resource: form)
      create(:idea_status_proposed)
      [%w[by_bike by_train], %w[by_train by_bike], %w[by_bike by_train]].each do |value|
        create(:native_survey_response, project: project).custom_field_answers.create!(custom_field: ranking, key: ranking.key, value: value)
      end
      view_averages = described_class.where(question_id: ranking.id).group(:value_text).average(:value_numeric)
      results_page_averages = ranking.average_rankings(Idea.where(project: project))

      expect(view_averages).to eq results_page_averages
    end

    it 'explodes matrix answers into one row per answered statement, with point and statement labels' do
      matrix = create(:custom_field_matrix_linear_scale, resource: form)
      value = { 'send_more_animals_to_space' => 1, 'ride_bicycles_more_often' => 3 }
      create(:custom_field_answer, answerable: response, custom_field: matrix, value: value)
      rows = described_class.where(input_id: response.id).order(:value_numeric)

      expect(rows.pluck(:statement_key, :statement_label, :value_numeric, :value_label, :value_text)).to eq [
        ['send_more_animals_to_space', 'We should send more animals into space', 1, 'Strongly disagree', nil],
        ['ride_bicycles_more_often', 'We should ride our bicycles more often', 3, nil, nil]
      ]
    end

    it 'gives the same matrix counts as the survey results page' do
      matrix = create(:custom_field_matrix_linear_scale, resource: form)
      create(:idea_status_proposed)
      [
        { 'send_more_animals_to_space' => 1, 'ride_bicycles_more_often' => 3 },
        { 'send_more_animals_to_space' => 5, 'ride_bicycles_more_often' => 3, 'deleted_statement' => 2 },
        { 'send_more_animals_to_space' => 7, 'ride_bicycles_more_often' => 2.5 },
        { 'ride_bicycles_more_often' => 3.0 }
      ].each do |value|
        create(:native_survey_response, project: project).custom_field_answers.create!(custom_field: matrix, key: matrix.key, value: value)
      end
      view_counts = described_class.where(question_id: matrix.id).group(:statement_key, :value_numeric).count
        .transform_keys { |statement_key, point| [statement_key, point.to_i] }

      results_page = Surveys::ResultsGenerator.new(project.phases.first).generate_result_for_field(matrix.id)
      results_page_counts = results_page[:linear_scales].flat_map do |statement_key, statement|
        statement[:answers].select { |answer| answer[:answer] && answer[:count] > 0 }
          .map { |answer| [[statement_key, answer[:answer]], answer[:count]] }
      end.to_h

      expect(view_counts).to eq results_page_counts
    end

    it 'labels a matrix point stored as a decimal like the whole point' do
      matrix = create(:custom_field_matrix_linear_scale, resource: form)
      create(:custom_field_answer, answerable: response, custom_field: matrix, value: { 'send_more_animals_to_space' => 5.0 })

      expect(described_class.find_by!(input_id: response.id).value_label).to eq 'Strongly agree'
    end

    # Matrix answers aren't type-checked on write, so the API can store any value.
    it 'keeps filters on value_numeric working when a matrix answer is not a number' do
      matrix = create(:custom_field_matrix_linear_scale, resource: form)
      value = { 'send_more_animals_to_space' => 'abc', 'ride_bicycles_more_often' => 4 }
      create(:custom_field_answer, answerable: response, custom_field: matrix, value: value)

      expect(described_class.where('value_numeric >= 4').pluck(:statement_key)).to eq ['ride_bicycles_more_often']
    end

    # The view's point-label lookups have one WHEN per point. If scales can go
    # higher, this fails: add the new points to both lookups.
    it 'labels the top point of the largest scale allowed' do
      top = CustomField::LINEAR_SCALE_MAX_RANGE.max
      label_attribute = "linear_scale_label_#{top}_multiloc"
      scale = create(:custom_field_linear_scale, resource: form, maximum: top, label_attribute => { 'en' => 'Top' })
      matrix = create(:custom_field_matrix_linear_scale, resource: form, maximum: top, label_attribute => { 'en' => 'Top' })
      create(:custom_field_answer, answerable: response, custom_field: scale, value: top)
      create(:custom_field_answer, answerable: response, custom_field: matrix, value: { 'send_more_animals_to_space' => top })

      expect(described_class.where(input_id: response.id).pluck(:value_label)).to eq %w[Top Top]
    end

    it 'records a file upload answer without the file name' do
      file_upload = create(:custom_field_file_upload, resource: form)
      value = { 'id' => create(:file_attachment).id, 'name' => 'jane_doe_cv.pdf' }
      create(:custom_field_answer, answerable: response, custom_field: file_upload, value: value)
      row = described_class.find_by!(input_id: response.id)

      expect(row.question_type).to eq 'file_upload'
      expect(row.attributes.values).not_to include(a_string_including('jane_doe'))
    end

    it 'counts the file uploads the survey results page counts' do
      file_upload = create(:custom_field_file_upload, resource: form)
      create(:idea_status_proposed)
      kept, deleted = create_list(:file_attachment, 2)
      [kept.id, deleted.id, create(:idea_file).id, 'not-a-uuid'].each do |id|
        create(:native_survey_response, project: project)
          .custom_field_answers.create!(custom_field: file_upload, key: file_upload.key, value: { 'id' => id, 'name' => 'upload.pdf' })
      end
      deleted.destroy!
      view_count = described_class.where(question_id: file_upload.id).count
      results_page_count = Surveys::ResultsGenerator.new(project.phases.first).generate_result_for_field(file_upload.id)[:questionResponseCount]

      expect(view_count).to eq results_page_count
      expect(results_page_count).to eq 2
    end

    describe 'mapping answers' do
      where(:factory, :geometry) do
        [
          [:custom_field_point, { 'type' => 'Point', 'coordinates' => [4.35, 50.85] }],
          [:custom_field_line, { 'type' => 'LineString', 'coordinates' => [[4.35, 50.85], [4.36, 50.86]] }],
          [:custom_field_polygon, { 'type' => 'Polygon', 'coordinates' => [[[4.35, 50.85], [4.36, 50.85], [4.36, 50.86], [4.35, 50.85]]] }],
          [:custom_field_multipoint, { 'type' => 'MultiPoint', 'coordinates' => [[4.35, 50.85], [4.36, 50.86]] }]
        ]
      end

      with_them do
        it 'gives the geometry as GeoJSON, with no text value' do
          question = create(factory, resource: form)
          create(:custom_field_answer, answerable: response, custom_field: question, value: geometry)
          row = described_class.find_by!(input_id: response.id)

          expect(row.question_type).to eq question.input_type
          expect(row.value_geojson).to eq geometry
          expect(row.value_text).to be_nil
        end
      end
    end

    describe 'mapping answer counts' do
      where(:factory, :answers) do
        [
          [:custom_field_point, [
            { 'type' => 'Point', 'coordinates' => [4.35, 50.85] },
            { 'type' => 'Point', 'coordinates' => [4.36, 50.86] }
          ]],
          [:custom_field_multipoint, [
            { 'type' => 'MultiPoint', 'coordinates' => [[4.35, 50.85], [4.36, 50.86]] },
            { 'type' => 'MultiPoint', 'coordinates' => [[4.37, 50.87]] }
          ]]
        ]
      end

      with_them do
        it 'counts the mapping answers the survey results page counts' do
          question = create(factory, resource: form)
          create(:idea_status_proposed)
          answers.each do |value|
            create(:native_survey_response, project: project)
              .custom_field_answers.create!(custom_field: question, key: question.key, value: value)
          end
          view_count = described_class.where(question_id: question.id).count
          results_page_count = Surveys::ResultsGenerator.new(project.phases.first).generate_result_for_field(question.id)[:questionResponseCount]

          expect(view_count).to eq results_page_count
          expect(results_page_count).to eq 2
        end
      end
    end

    it 'records a shapefile upload answer like a file upload: no file name, no geometry' do
      shapefile_upload = create(:custom_field_shapefile_upload, resource: form)
      value = { 'id' => create(:file_attachment).id, 'name' => 'jane_doe_garden.zip' }
      create(:custom_field_answer, answerable: response, custom_field: shapefile_upload, value: value)
      row = described_class.find_by!(input_id: response.id)

      expect(row.question_type).to eq 'shapefile_upload'
      expect(row.value_geojson).to be_nil
      expect(row.attributes.values).not_to include(a_string_including('jane_doe'))
    end

    it 'counts the shapefile uploads the survey results page counts' do
      shapefile_upload = create(:custom_field_shapefile_upload, resource: form)
      create(:idea_status_proposed)
      kept, deleted = create_list(:file_attachment, 2)
      [kept.id, deleted.id].each do |id|
        create(:native_survey_response, project: project)
          .custom_field_answers.create!(custom_field: shapefile_upload, key: shapefile_upload.key, value: { 'id' => id, 'name' => 'shapes.zip' })
      end
      deleted.destroy!
      view_count = described_class.where(question_id: shapefile_upload.id).count
      results_page_count = Surveys::ResultsGenerator.new(project.phases.first).generate_result_for_field(shapefile_upload.id)[:questionResponseCount]

      expect(view_count).to eq results_page_count
      expect(results_page_count).to eq 1
    end
  end
end
