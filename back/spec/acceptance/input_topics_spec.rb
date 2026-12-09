# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'InputTopics' do
  explanation 'Input topics are project-specific tags for categorizing inputs'
  header 'Content-Type', 'application/json'

  let(:project) { create(:project) }
  let(:project_id) { project.id }

  get 'web_api/v1/projects/:project_id/input_topics' do
    parameter :parent_id, 'Filter input topics to only those that are children of the specified parent topic ID', required: false
    parameter :depth, 'Filter input topics to only those at the specified depth (0 for root topics)', required: false
    parameter :sort, 'Sort method: "custom" (default, tree order), "ideas_count" (ascending), "-ideas_count" (descending)', required: false

    before do
      @input_topics = create_list(:input_topic, 3, project: project)
    end

    example_request 'List all input topics for a project' do
      assert_status(200)
      expect(response_data.size).to eq 3
    end

    example 'List inputs topics that are the children of a specific parent topic' do
      parent_topic = create(:input_topic, project: project)
      child_topic1 = create(:input_topic, project: project, parent: parent_topic)
      child_topic2 = create(:input_topic, project: project, parent: parent_topic)

      do_request(parent_id: parent_topic.id)
      assert_status(200)
      expect(response_data.size).to eq 2
      expect(response_data.pluck(:id)).to contain_exactly(child_topic1.id, child_topic2.id)
    end

    example 'List only root inputs topics' do
      subtopic = create(:input_topic, project: project)
      create(:input_topic, project: project, parent: subtopic)

      do_request(depth: 0)
      assert_status(200)
      expect(response_data.size).to eq 4 # 3 from before + 1 new root
      response_data.each do |topic|
        expect(topic.dig(:attributes, :depth)).to eq 0
      end
    end

    example 'List input topics sorted by tree order (lft)' do
      @input_topics[2].move_to_left_of(@input_topics[0])

      do_request

      expect(response_data.size).to eq 3
      expect(response_data.dig(0, :id)).to eq @input_topics[2].id
    end

    example 'List input topics sorted by ideas_count descending' do
      # Create ideas with different topic counts
      create_list(:idea, 3, project: project, input_topics: [@input_topics[0]])
      create_list(:idea, 1, project: project, input_topics: [@input_topics[1]])
      create_list(:idea, 2, project: project, input_topics: [@input_topics[2]])

      do_request sort: '-ideas_count'

      expect(response_data.size).to eq 3
      # Most ideas first
      expect(response_data.dig(0, :id)).to eq @input_topics[0].id # 3 ideas
      expect(response_data.dig(1, :id)).to eq @input_topics[2].id # 2 ideas
      expect(response_data.dig(2, :id)).to eq @input_topics[1].id # 1 idea
    end

    example 'List input topics sorted by ideas_count ascending' do
      # Create ideas with different topic counts
      create_list(:idea, 3, project: project, input_topics: [@input_topics[0]])
      create_list(:idea, 1, project: project, input_topics: [@input_topics[1]])
      create_list(:idea, 2, project: project, input_topics: [@input_topics[2]])

      do_request sort: 'ideas_count'

      expect(response_data.size).to eq 3
      # Least ideas first
      expect(response_data.dig(0, :id)).to eq @input_topics[1].id # 1 idea
      expect(response_data.dig(1, :id)).to eq @input_topics[2].id # 2 ideas
      expect(response_data.dig(2, :id)).to eq @input_topics[0].id # 3 ideas
    end

    context 'with internal topics' do
      let(:public_parent) { @input_topics[0] }
      let!(:internal_topic) { create(:input_topic, project: project, internal: true) }
      let!(:child_of_internal) { create(:input_topic, project: project, parent: internal_topic) }
      let!(:internal_child) { create(:input_topic, project: project, parent: public_parent, internal: true) }

      example 'List only the public topics to a resident', document: false do
        header_token_for create(:user)
        do_request

        assert_status(200)
        expect(response_data.pluck(:id)).to match_array @input_topics.map(&:id)
        parent_data = response_data.find { |topic| topic[:id] == public_parent.id }
        expect(parent_data.dig(:attributes, :children_count)).to eq 0
        expect(parent_data.dig(:relationships, :children, :data)).to eq []
      end

      example 'List the internal topics too to a moderator of the project', document: false do
        header_token_for create(:project_moderator, projects: [project])
        do_request

        assert_status(200)
        expect(response_data.pluck(:id)).to include(internal_topic.id, child_of_internal.id, internal_child.id)
        expect(response_data.find { |topic| topic[:id] == internal_topic.id }.dig(:attributes, :internal)).to be true
      end
    end
  end

  # Shallow route - no project_id needed
  get 'web_api/v1/input_topics/:id' do
    let(:input_topic) { create(:input_topic, project: project) }
    let(:id) { input_topic.id }

    example_request 'Get one input topic by ID' do
      assert_status(200)
      expect(response_data[:id]).to eq id
      expect(response_data.dig(:relationships, :project, :data, :id)).to eq project.id
    end

    context 'when the topic is internal' do
      let(:input_topic) { create(:input_topic, project: project, internal: true) }

      example '[error] Get an internal topic as a resident', document: false do
        header_token_for create(:user)
        do_request
        assert_status(401)
      end

      example 'Get an internal topic as a moderator of the project', document: false do
        header_token_for create(:project_moderator, projects: [project])
        do_request
        assert_status(200)
      end
    end
  end

  context 'when admin' do
    before do
      header_token_for create(:admin)
      create_list(:input_topic, 3, project: project)
    end

    post 'web_api/v1/projects/:project_id/input_topics' do
      with_options scope: :input_topic do
        parameter :title_multiloc, 'The title of the input topic, as a multiloc string', required: true
        parameter :description_multiloc, 'The description of the input topic, as a multiloc string', required: false
        parameter :icon, 'A single emoji', required: false
        parameter :parent_id, 'The parent topic ID (for creating subtopics)', required: false
      end
      ValidationErrorHelper.new.error_fields(self, InputTopic)

      let(:input_topic) { build(:input_topic) }
      let(:title_multiloc) { input_topic.title_multiloc }
      let(:description_multiloc) { { 'en' => 'A test description' } }

      example_request 'Create an input topic' do
        assert_status(201)
        expect(response_data.dig(:attributes, :title_multiloc).stringify_keys).to match title_multiloc
        expect(response_data.dig(:attributes, :description_multiloc).stringify_keys).to match description_multiloc
        expect(response_data.dig(:relationships, :project, :data, :id)).to eq project.id
      end

      describe 'creating a subtopic' do
        let(:parent_topic) { create(:input_topic, project: project) }
        let(:parent_id) { parent_topic.id }
        let(:title_multiloc) { { 'en' => 'Subtopic title' } }

        example_request 'Create a subtopic under a parent topic' do
          assert_status(201)
          expect(response_data.dig(:attributes, :title_multiloc).stringify_keys).to match title_multiloc
          expect(response_data.dig(:attributes, :depth)).to eq 1
          expect(response_data.dig(:relationships, :parent, :data, :id)).to eq parent_topic.id
        end
      end
    end

    # Shallow route - no project_id needed
    patch 'web_api/v1/input_topics/:id' do
      with_options scope: :input_topic do
        parameter :title_multiloc, 'The title of the input topic, as a multiloc string'
        parameter :description_multiloc, 'The description of the input topic, as a multiloc string'
        parameter :icon, 'A single emoji'
        parameter :internal, 'Whether only the moderators of the project see the topic. Children of an internal topic are hidden from others too.'
      end
      ValidationErrorHelper.new.error_fields(self, InputTopic)

      let(:input_topic) { create(:input_topic, project: project) }
      let(:id) { input_topic.id }
      let(:title_multiloc) { { 'en' => 'Updated title' } }
      let(:description_multiloc) { { 'en' => 'Updated description' } }
      let(:internal) { true }

      example_request 'Update an input topic' do
        assert_status(200)
        expect(response_data.dig(:attributes, :title_multiloc).stringify_keys).to match title_multiloc
        expect(response_data.dig(:attributes, :description_multiloc).stringify_keys).to match description_multiloc
        expect(response_data.dig(:attributes, :internal)).to be true
      end
    end

    # Shallow route - no project_id needed
    patch 'web_api/v1/input_topics/:id/move' do
      with_options scope: :input_topic do
        parameter :position, 'The position to move to: child, left, right, or root', required: true
        parameter :target_id, 'The target topic ID for child/left/right positions'
      end

      let(:input_topics) { create_list(:input_topic, 3, project: project) }
      let(:id) { input_topics.last.id }
      let(:position) { 'left' }
      let(:target_id) { input_topics.first.id }

      example_request 'Move an input topic to a new position' do
        assert_status(200)
        expect(input_topics.last.reload.lft).to be < input_topics.first.reload.lft
      end

      describe 'moving subtopics' do
        let(:parent_topic) { create(:input_topic, project: project) }
        let!(:subtopic1) { create(:input_topic, project: project, parent: parent_topic, title_multiloc: { en: 'Subtopic 1' }) }
        let!(:subtopic2) { create(:input_topic, project: project, parent: parent_topic, title_multiloc: { en: 'Subtopic 2' }) }
        let!(:subtopic3) { create(:input_topic, project: project, parent: parent_topic, title_multiloc: { en: 'Subtopic 3' }) }
        let(:id) { subtopic3.id }
        let(:position) { 'left' }
        let(:target_id) { subtopic1.id }

        example 'Move a subtopic to a new position within its parent' do
          # subtopic3 should be last initially
          expect(subtopic3.reload.lft).to be > subtopic2.reload.lft
          expect(subtopic3.reload.lft).to be > subtopic1.reload.lft

          do_request

          assert_status(200)
          # After moving left of subtopic1, subtopic3 should be first
          expect(subtopic3.reload.lft).to be < subtopic1.reload.lft
          expect(subtopic3.reload.lft).to be < subtopic2.reload.lft
          # Should still have the same parent
          expect(subtopic3.reload.parent_id).to eq parent_topic.id
        end
      end
    end

    # Shallow route - no project_id needed
    delete 'web_api/v1/input_topics/:id' do
      let(:input_topic) { create(:input_topic, project: project) }
      let!(:id) { input_topic.id }

      example 'Delete an input topic' do
        old_count = InputTopic.count
        do_request
        assert_status(200)
        expect { InputTopic.find(id) }.to raise_error(ActiveRecord::RecordNotFound)
        expect(InputTopic.count).to eq(old_count - 1)
      end

      context 'with a subtopic' do
        let(:parent) { create(:input_topic, project: project) }
        let(:input_topic) { create(:input_topic, project: project, parent:) }

        example 'Delete a subtopic: its inputs move to the parent, keeping who tagged them', document: false do
          by_ai = create(:idea, project: project)
          by_resident = create(:idea, project: project)
          IdeasInputTopic.create!(idea: by_ai, input_topic:, auto_tagging_method: 'nlp_topic')
          IdeasInputTopic.create!(idea: by_resident, input_topic:, source: 'resident')

          do_request
          assert_status(200)
          expect(parent.ideas_input_topics.to_h { |tagging| [tagging.idea_id, [tagging.source, tagging.auto_tagging_method]] })
            .to eq(by_ai.id => %w[ai nlp_topic], by_resident.id => ['resident', nil])
        end
      end
    end
  end

  context 'when merging tags' do
    let(:moderator) { create(:project_moderator, projects: [project]) }
    let(:input_topic) { create(:input_topic, project: project) }
    let(:into) { create(:input_topic, project: project) }
    let(:id) { input_topic.id }
    let(:into_id) { into.id }
    let(:idea) { create(:idea, project: project) }

    before do
      header_token_for moderator
      IdeasInputTopic.create!(idea:, input_topic:, source: 'resident')
    end

    post 'web_api/v1/input_topics/:id/merge' do
      with_options scope: :input_topic do
        parameter :into_id, 'The tag of the same project to merge this one into. Its taggings move there, keeping who set them, and this tag is deleted.', required: true
      end

      example_request 'Merge a tag into another' do
        assert_status 200
        expect(response_data[:id]).to eq into.id
        expect(InputTopic.exists?(input_topic.id)).to be false
        expect(into.ideas_input_topics.map { |tagging| [tagging.idea_id, tagging.source] }).to eq [[idea.id, 'resident']]
      end

      context 'with a tag of another project' do
        let(:into) { create(:input_topic) }

        example_request '[error] Merge into a tag of another project', document: false do
          assert_status 401
          expect(InputTopic.exists?(input_topic.id)).to be true
        end
      end

      context 'with a tag that has child tags' do
        before { create(:input_topic, project: project, parent: input_topic) }

        example_request '[error] Merge a tag with child tags' do
          assert_status 422
          expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'has_children'
        end
      end

      context 'for a resident' do
        before { header_token_for create(:user) }

        example_request '[error] Merge without moderating the project', document: false do
          assert_status 401
        end
      end
    end
  end

  context 'when project moderator' do
    let(:moderator) { create(:project_moderator, projects: [project]) }

    before { header_token_for moderator }

    post 'web_api/v1/projects/:project_id/input_topics' do
      with_options scope: :input_topic do
        parameter :title_multiloc, 'The title of the input topic, as a multiloc string', required: true
      end

      let(:title_multiloc) { { 'en' => 'Moderator topic' } }

      example_request 'Create an input topic as project moderator' do
        assert_status(201)
        expect(response_data.dig(:attributes, :title_multiloc).stringify_keys).to match title_multiloc
      end
    end

    # Shallow route - no project_id needed
    patch 'web_api/v1/input_topics/:id' do
      with_options scope: :input_topic do
        parameter :title_multiloc, 'The title of the input topic, as a multiloc string'
        parameter :icon, 'A single emoji'
      end

      let(:input_topic) { create(:input_topic, project: project) }
      let(:id) { input_topic.id }
      let(:title_multiloc) { { 'en' => 'Updated by moderator' } }

      example_request 'Update an input topic as project moderator' do
        assert_status(200)
        expect(response_data.dig(:attributes, :title_multiloc).stringify_keys).to match title_multiloc
      end

      describe 'with markup as the icon' do
        let(:icon) { '<img src=x onerror=alert(1)>' }

        example_request '[error] Cannot store markup as the icon' do
          assert_status(422)
          expect(json_response_body.dig(:errors, :icon)).to eq [{ error: 'invalid' }]
          expect(input_topic.reload.icon).to eq '🏥'
        end
      end
    end

    # Shallow route - no project_id needed
    delete 'web_api/v1/input_topics/:id' do
      let(:input_topic) { create(:input_topic, project: project) }
      let!(:id) { input_topic.id }

      example 'Delete an input topic as project moderator' do
        old_count = InputTopic.count
        do_request
        assert_status(200)
        expect { InputTopic.find(id) }.to raise_error(ActiveRecord::RecordNotFound)
        expect(InputTopic.count).to eq(old_count - 1)
      end
    end

    context 'for a different project' do
      let(:other_project) { create(:project) }
      let(:other_project_id) { other_project.id }

      post 'web_api/v1/projects/:project_id/input_topics' do
        with_options scope: :input_topic do
          parameter :title_multiloc, 'The title of the input topic, as a multiloc string', required: true
        end

        let(:project_id) { other_project_id }
        let(:title_multiloc) { { 'en' => 'Should fail' } }

        example_request 'Cannot create input topic for other project' do
          assert_status(401)
        end
      end
    end
  end

  context 'when regular user' do
    before { header_token_for create(:user) }

    post 'web_api/v1/projects/:project_id/input_topics' do
      with_options scope: :input_topic do
        parameter :title_multiloc, 'The title of the input topic, as a multiloc string', required: true
      end

      let(:title_multiloc) { { 'en' => 'Test topic' } }

      example_request 'Cannot create an input topic' do
        assert_status(401)
      end
    end

    # Shallow route - no project_id needed
    patch 'web_api/v1/input_topics/:id' do
      with_options scope: :input_topic do
        parameter :title_multiloc, 'The title of the input topic, as a multiloc string'
      end

      let(:id) { create(:input_topic, project: project).id }
      let(:title_multiloc) { { 'en' => 'Updated' } }

      example_request 'Cannot update an input topic' do
        assert_status(401)
      end
    end

    # Shallow route - no project_id needed
    delete 'web_api/v1/input_topics/:id' do
      let(:id) { create(:input_topic, project: project).id }

      example_request 'Cannot delete an input topic' do
        assert_status(401)
      end
    end
  end
end
