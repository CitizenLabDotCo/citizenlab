# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Input tags' do
  explanation 'Managers tag inputs with the tags of their project: ideas and survey responses alike. ' \
              'The tags of a survey response are staff data, which its respondent does not see.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    create(:idea_status_proposed)
  end

  let(:project) { create(:single_phase_native_survey_project) }
  let(:survey_phase) { project.phases.first }
  let(:respondent) { create(:user) }
  let(:response_attributes) { { project:, creation_phase: survey_phase, title_multiloc: {}, body_multiloc: {} } }
  let!(:first_response) { create(:native_survey_response, **response_attributes, author: respondent) }
  let!(:second_response) { create(:native_survey_response, **response_attributes) }
  let!(:parking) { create(:input_topic, project:) }
  let!(:safety) { create(:input_topic, project:) }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }

  patch 'web_api/v1/ideas/bulk_tags' do
    parameter :ids, 'The ids of the inputs. When one of them or one of the tags cannot be changed, nothing is.', required: true
    parameter :add_topic_ids, 'The ids of the project tags to add to every input', required: false
    parameter :remove_topic_ids, 'The ids of the project tags to remove from every input', required: false

    let(:ids) { [first_response.id, second_response.id] }
    let(:add_topic_ids) { [parking.id] }

    example_request 'Tag survey responses' do
      assert_status 204
      expect(first_response.reload.input_topics).to eq [parking]
      expect(second_response.reload.input_topics).to eq [parking]
      expect(IdeasInputTopic.pluck(:source)).to eq %w[manager manager]
    end

    context 'when removing a tag' do
      let(:add_topic_ids) { [safety.id] }
      let(:remove_topic_ids) { [parking.id] }

      before { first_response.input_topics << parking }

      example_request 'Swap a tag on survey responses' do
        assert_status 204
        expect(first_response.reload.input_topics).to eq [safety]
        expect(second_response.reload.input_topics).to eq [safety]
      end
    end

    context 'with ideas' do
      let(:ideation_project) { create(:single_phase_ideation_project) }
      let(:idea) { create(:idea, project: ideation_project, phases: ideation_project.phases) }
      let(:ids) { [idea.id] }
      let(:add_topic_ids) { [create(:input_topic, project: ideation_project).id] }
      let(:user) { create(:admin) }

      example_request 'Tag ideas', document: false do
        assert_status 204
        expect(idea.reload.input_topic_ids).to eq add_topic_ids
      end
    end

    context 'with a tag of another project' do
      let(:add_topic_ids) { [parking.id, create(:input_topic).id] }

      example_request 'Nothing is changed', document: false do
        assert_status 404
        expect(IdeasInputTopic.count).to eq 0
      end
    end

    context 'with an input of another project' do
      let(:ids) { [first_response.id, create(:native_survey_response).id] }

      example_request 'Nothing is changed', document: false do
        assert_status 401
        expect(IdeasInputTopic.count).to eq 0
      end
    end

    context 'with an unknown input' do
      let(:ids) { [first_response.id, SecureRandom.uuid] }

      example_request 'Nothing is changed', document: false do
        assert_status 404
        expect(IdeasInputTopic.count).to eq 0
      end
    end

    context 'for the respondent' do
      let(:user) { respondent }
      let(:ids) { [first_response.id] }

      example_request 'Tagging is not allowed', document: false do
        assert_status 401
        expect(IdeasInputTopic.count).to eq 0
      end
    end
  end

  context 'with tagged survey responses' do
    before { first_response.input_topics << parking }

    get 'web_api/v1/ideas' do
      parameter :input_topics, 'Filter by tags, including their subtags', required: false

      example 'List the survey responses with a tag' do
        do_request(phase: survey_phase.id, transitive: false, survey_responses: true, input_topics: [parking.id])

        assert_status 200
        expect(response_data.pluck(:id)).to eq [first_response.id]
        expect(response_data.dig(0, :relationships, :input_topics, :data)).to eq [{ id: parking.id, type: 'input_topic' }]
      end
    end

    get 'web_api/v1/ideas/filter_counts' do
      example 'Count the survey responses per tag, ignoring the tag filter' do
        do_request(phase: survey_phase.id, transitive: false, survey_responses: true, input_topics: [safety.id])

        assert_status 200
        expect(response_data.dig(:attributes, :input_topic_id)).to eq({ parking.id.to_sym => 1 })
        expect(response_data.dig(:attributes, :total)).to eq 0
      end
    end

    get 'web_api/v1/ideas/:id' do
      let(:id) { first_response.id }

      example_request 'A manager sees the tags of a survey response', document: false do
        assert_status 200
        expect(response_data.dig(:relationships, :input_topics, :data)).to eq [{ id: parking.id, type: 'input_topic' }]
      end

      context 'for the respondent' do
        let(:user) { respondent }

        example_request 'The tags are left out', document: false do
          assert_status 200
          expect(response_data[:relationships]).not_to have_key(:input_topics)
          expect(json_response_body[:included].to_a.pluck(:type)).not_to include('input_topic')
        end
      end
    end

    get 'web_api/v1/projects/:project_id/input_topics' do
      let(:project_id) { project.id }
      let(:user) { respondent }

      let!(:another_response) { create(:native_survey_response, **response_attributes, author: respondent, input_topics: [parking]) }
      let!(:idea) { create(:idea, project:, input_topics: [safety]) }

      example 'The tags of survey responses do not count in the order by count', document: false do
        do_request(sort: '-ideas_count')

        assert_status 200
        expect(response_data.pluck(:id)).to eq [safety.id, parking.id]
      end
    end
  end

  post 'web_api/v1/phases/:phase_id/inputs' do
    let(:project) { create(:project_with_active_native_survey_phase) }
    let(:phase_id) { survey_phase.id }
    let(:user) { create(:user) }

    example 'A respondent cannot tag their own response', document: false do
      do_request(idea: { publication_status: 'published', topic_ids: [parking.id], input_topic_ids: [parking.id] })

      assert_status 201
      expect(Idea.find(response_data[:id]).input_topics).to be_empty
    end
  end

  context 'with an internal tag on an idea' do
    let(:project) { create(:single_phase_ideation_project) }
    let(:first_response) { nil }
    let(:second_response) { nil }
    let!(:internal_tag) { create(:input_topic, project:, internal: true) }
    let!(:idea) { create(:idea, project:, phases: project.phases, input_topics: [parking, internal_tag]) }

    get 'web_api/v1/ideas/filter_counts' do
      example 'A resident does not count the internal tags', document: false do
        header_token_for respondent
        do_request(projects: [project.id])

        assert_status 200
        expect(response_data.dig(:attributes, :input_topic_id)).to eq({ parking.id.to_sym => 1 })
      end

      example 'A manager counts the internal tags', document: false do
        do_request(projects: [project.id])

        assert_status 200
        expect(response_data.dig(:attributes, :input_topic_id)).to eq({ parking.id.to_sym => 1, internal_tag.id.to_sym => 1 })
      end

      example 'The public tag counts leave out the internal tags', document: false do
        do_request(projects: [project.id])

        assert_status 200
        expect(response_data.dig(:attributes, :public_input_topic_id)).to eq({ parking.id.to_sym => 1 })
      end
    end

    get 'web_api/v1/ideas/:id' do
      let(:id) { idea.id }

      example 'A resident does not see the internal tags', document: false do
        header_token_for respondent
        do_request

        assert_status 200
        expect(response_data.dig(:relationships, :input_topics, :data).pluck(:id)).to eq [parking.id]
        expect(json_response_body[:included].select { |item| item[:type] == 'input_topic' }.pluck(:id)).to eq [parking.id]
      end
    end
  end

  context 'with an auto tag on a public tag' do
    let(:project) { create(:single_phase_ideation_project) }
    let(:first_response) { nil }
    let(:second_response) { nil }
    let!(:auto_tagged) { create(:idea, project:, phases: project.phases) }
    let!(:tagged) { create(:idea, project:, phases: project.phases, input_topics: [safety]) }

    before do
      IdeasInputTopic.create!(idea: auto_tagged, input_topic: parking, auto_tagging_method: 'nlp_topic')
      create(:idea, project:, phases: project.phases, input_topics: [safety])
    end

    get 'web_api/v1/ideas' do
      example 'A resident filtering on the tag does not find the auto-tagged idea', document: false do
        header_token_for respondent
        do_request(projects: [project.id], input_topics: [parking.id])

        assert_status 200
        expect(response_data).to be_empty
      end

      example 'A manager filtering on the tag finds it', document: false do
        do_request(projects: [project.id], input_topics: [parking.id])

        assert_status 200
        expect(response_data.pluck(:id)).to eq [auto_tagged.id]
        expect(response_data.dig(0, :attributes, :topic_sources)).to eq({ parking.id.to_sym => 'ai' })
      end

      example 'A manager lists the inputs without tags', document: false do
        untagged = create(:idea, project:, phases: project.phases)

        do_request(projects: [project.id], without_input_topics: true)
        expect(response_data.pluck(:id)).to eq [untagged.id]
      end

      example 'A manager filters on the tags people set and on the auto tags', document: false do
        do_request(projects: [project.id], input_topics_by_ai: [parking.id])
        expect(response_data.pluck(:id)).to eq [auto_tagged.id]

        do_request(projects: [project.id], input_topics_by_people: [parking.id])
        expect(response_data.pluck(:id)).to be_empty

        do_request(projects: [project.id], input_topics_by_people: [safety.id], input_topics_by_ai: [parking.id])
        expect(response_data.pluck(:id)).to be_empty

        IdeasInputTopic.create!(idea: tagged, input_topic: parking, auto_tagging_method: 'nlp_topic')
        do_request(projects: [project.id], input_topics_by_people: [safety.id], input_topics_by_ai: [parking.id])
        expect(response_data.pluck(:id)).to eq [tagged.id]
      end

      example 'A resident filtering on AI tags finds nothing', document: false do
        header_token_for respondent
        do_request(projects: [project.id], input_topics_by_ai: [parking.id])

        assert_status 200
        expect(response_data).to be_empty
        expect(json_response_body.dig(:data, 0, :attributes)).to be_nil
      end
    end

    get 'web_api/v1/ideas/filter_counts' do
      example 'A resident does not count the auto tags', document: false do
        header_token_for respondent
        do_request(projects: [project.id])

        assert_status 200
        expect(response_data.dig(:attributes, :input_topic_id)).to eq({ safety.id.to_sym => 2 })
      end

      example 'A manager counts the auto tags', document: false do
        do_request(projects: [project.id])

        assert_status 200
        expect(response_data.dig(:attributes, :input_topic_id)).to eq({ safety.id.to_sym => 2, parking.id.to_sym => 1 })
      end

      example 'A manager counts per tag the inputs people and AI tagged', document: false do
        do_request(projects: [project.id])

        assert_status 200
        expect(response_data.dig(:attributes, :input_topic_id_by_people)).to eq({ safety.id.to_sym => 2 })
        expect(response_data.dig(:attributes, :input_topic_id_by_ai)).to eq({ parking.id.to_sym => 1 })

        do_request(projects: [project.id], input_topics_by_ai: [parking.id])
        expect(response_data.dig(:attributes, :input_topic_id_by_ai)).to eq({ parking.id.to_sym => 1 })
        expect(response_data.dig(:attributes, :input_topic_id_by_people)).to eq({})
      end

      example 'A resident gets no counts per source', document: false do
        header_token_for respondent
        do_request(projects: [project.id])

        expect(response_data[:attributes].keys).not_to include(:input_topic_id_by_people, :input_topic_id_by_ai)
      end

      example 'The public tag counts leave out the auto tags, for a manager too', document: false do
        do_request(projects: [project.id])

        assert_status 200
        expect(response_data.dig(:attributes, :public_input_topic_id)).to eq({ safety.id.to_sym => 2 })
      end
    end

    get 'web_api/v1/projects/:project_id/input_topics' do
      let(:project_id) { project.id }

      let!(:more_auto_tagged) do
        create_list(:idea, 2, project:, phases: project.phases).each do |idea|
          IdeasInputTopic.create!(idea:, input_topic: parking, auto_tagging_method: 'nlp_topic')
        end
      end

      example 'A resident sorting by inputs leaves out the auto tags', document: false do
        header_token_for respondent
        do_request(sort: '-ideas_count')

        assert_status 200
        expect(response_data.pluck(:id)).to eq [safety.id, parking.id]
      end

      example 'A manager sorting by inputs counts them', document: false do
        do_request(sort: '-ideas_count')

        assert_status 200
        expect(response_data.pluck(:id)).to eq [parking.id, safety.id]
      end
    end
  end

  context 'when a manager changes the tags in the form' do
    let(:project) { create(:single_phase_ideation_project) }
    let(:first_response) { nil }
    let(:second_response) { nil }
    let!(:idea) { create(:idea, project:, phases: project.phases) }

    before { IdeasInputTopic.create!(idea:, input_topic: safety, source: 'resident') }

    patch 'web_api/v1/ideas/:id' do
      with_options scope: :idea do
        parameter :topic_ids, 'The ids of the project tags of the input', required: false
      end

      let(:id) { idea.id }
      let(:topic_ids) { [safety.id, parking.id] }

      example_request 'The tags they add are set by a manager, the others keep who set them', document: false do
        assert_status 200
        expect(idea.ideas_input_topics.to_h { |tagging| [tagging.input_topic_id, tagging.source] })
          .to eq(safety.id => 'resident', parking.id => 'manager')
      end
    end
  end
end
