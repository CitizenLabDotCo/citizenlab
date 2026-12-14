# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Idea', admin_api: true do
  before do
    header 'Content-Type', 'application/json'
    header 'Authorization', ENV.fetch('ADMIN_API_TOKEN')
  end

  let(:idea) { create(:idea_with_topics) }
  let(:idea_id) { idea.id }

  get 'admin_api/ideas' do
    parameter :sort, 'Sort order: trending, popular, or new', required: false
    parameter :projects, 'Filter by project IDs', required: false
    parameter :topics, 'Filter by topic IDs', required: false
    parameter :limit, 'Maximum number of ideas to return', required: false

    before do
      header 'tenant', Tenant.current.id

      @project = create(:project)
      @idea_old = create(:idea, project: @project, publication_status: 'published', published_at: 3.days.ago)
      @idea_mid = create(:idea, project: @project, publication_status: 'published', published_at: 2.days.ago)
      @idea_new = create(:idea, project: @project, publication_status: 'published', published_at: 1.day.ago)
      create(:idea_image, idea: @idea_new)
      create(:idea, publication_status: 'draft') # should not appear
    end

    example_request 'List public ideas' do
      expect(status).to eq 200
      json_response = json_parse(response_body)
      expect(json_response[:ideas].size).to eq 3
    end

    example 'List ideas sorted by newest' do
      do_request(sort: 'new')
      expect(status).to eq 200
      json_response = json_parse(response_body)
      ids = json_response[:ideas].pluck(:id)
      expect(ids).to eq [@idea_new.id, @idea_mid.id, @idea_old.id]
    end

    example 'Filter ideas by project' do
      other_project = create(:project)
      create(:idea, project: other_project, publication_status: 'published')

      do_request(projects: [@project.id])
      expect(status).to eq 200
      json_response = json_parse(response_body)
      expect(json_response[:ideas].size).to eq 3
      expect(json_response[:ideas].pluck(:project_id)).to all(eq(@project.id))
    end

    example 'Limit the number of ideas' do
      do_request(limit: 2)
      expect(status).to eq 200
      json_response = json_parse(response_body)
      expect(json_response[:ideas].size).to eq 2
    end

    example 'Filter ideas by topic' do
      topic = create(:input_topic)
      create(:ideas_input_topic, idea: @idea_new, input_topic: topic)

      do_request(sort: 'trending', topics: [topic.id])
      expect(status).to eq 200
      json_response = json_parse(response_body)
      expect(json_response[:ideas].size).to eq 1
      expect(json_response[:ideas].first[:id]).to eq @idea_new.id
    end

    example 'Ideas include images' do
      do_request
      expect(status).to eq 200
      json_response = json_parse(response_body)
      idea_with_image = json_response[:ideas].find { |i| i[:id] == @idea_new.id }
      expect(idea_with_image[:idea_images]).to be_present
      expect(idea_with_image[:idea_images].first[:versions]).to be_a(Hash)
    end

    describe 'dislikes_enabled' do
      def dislikes_enabled_for(idea)
        do_request(projects: [idea.project_id])
        expect(status).to eq 200
        json_parse(response_body)[:ideas].find { |i| i[:id] == idea.id }[:dislikes_enabled]
      end

      example 'is false for proposals, which cannot be disliked' do
        proposal = create(:proposal)
        expect(dislikes_enabled_for(proposal)).to be false
      end

      context 'for ideas in an active ideation phase' do
        where(:reacting_dislike_enabled) { [true, false] }

        with_them do
          example 'follows the phase setting' do
            phase = create(:phase, :ongoing, reacting_dislike_enabled: reacting_dislike_enabled)
            idea = create(:idea, project: phase.project, phases: [phase])
            expect(dislikes_enabled_for(idea)).to be reacting_dislike_enabled
          end
        end
      end

      example 'uses the latest ended phase once no phase is active' do
        project = create(:project)
        create(:phase, project: project, start_at: 20.days.ago, end_at: 15.days.ago, reacting_dislike_enabled: false)
        create(:phase, project: project, start_at: 10.days.ago, end_at: 5.days.ago, reacting_dislike_enabled: true)
        idea = create(:idea, project: project, phases: project.phases)
        expect(dislikes_enabled_for(idea)).to be true
      end

      example 'ignores phases that have not started yet' do
        project = create(:project)
        create(:phase, project: project, start_at: 20.days.ago, end_at: 15.days.ago, reacting_dislike_enabled: true)
        create(:phase, project: project, start_at: 5.days.from_now, end_at: 10.days.from_now, reacting_dislike_enabled: false)
        idea = create(:idea, project: project, phases: project.phases)
        expect(dislikes_enabled_for(idea)).to be true
      end

      example 'ignores later phases without reactions, such as voting' do
        project = create(:project)
        create(:phase, project: project, start_at: 20.days.ago, end_at: 15.days.ago, reacting_dislike_enabled: true)
        create(:single_voting_phase, project: project, start_at: 10.days.ago, end_at: 5.days.ago)
        idea = create(:idea, project: project, phases: project.phases)
        expect(dislikes_enabled_for(idea)).to be true
      end
    end
  end

  get 'admin_api/ideas/:idea_id' do
    example_request 'Find an idea by id' do
      expect(status).to eq 200
      json_response = json_parse(response_body)
      expect(json_response[:idea][:id]).to eq idea_id
      expect(json_response[:idea][:title_multiloc].stringify_keys).to eq idea.title_multiloc
      expect(json_response[:idea][:body_multiloc].stringify_keys).to eq idea.body_multiloc
      expect(json_response[:idea][:input_topics].pluck(:id)).to match_array(idea.input_topic_ids)
      expect(json_response[:idea][:author][:id]).to eq idea.author_id
    end
  end
end
