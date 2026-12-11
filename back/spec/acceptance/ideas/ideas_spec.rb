# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Ideas' do
  explanation 'Proposals from citizens to the city.'

  before { header 'Content-Type', 'application/json' }

  context 'when resident' do
    let(:user) { create(:user) }

    before do
      @user = user
      header_token_for user
      create(:idea_status_proposed)
    end

    get 'web_api/v1/ideas/as_markers' do
      with_options scope: :page do
        parameter :number, 'Page number'
        parameter :size, 'Number of ideas per page'
      end
      parameter :topics, 'Filter by topics (OR)', required: false
      parameter :projects, 'Filter by projects (OR)', required: false
      parameter :phase, 'Filter by project phase', required: false
      parameter :author, 'Filter by author (user id)', required: false
      parameter :idea_status, 'Filter by status (idea status id)', required: false
      parameter :search, 'Filter by searching in title and body', required: false
      parameter :publication_status, 'Return only ideas with the specified publication status; returns all pusblished ideas by default', required: false
      parameter :bounding_box, 'Given an [x1,y1,x2,y2] array of doubles (x being latitude and y being longitude), the idea markers are filtered to only retain those within the (x1,y1)-(x2,y2) box.', required: false
      parameter :project_publication_status, "Filter by project publication_status. One of #{AdminPublication::PUBLICATION_STATUSES.join(', ')}", required: false
      parameter :feedback_needed, 'Filter out ideas that need feedback', required: false
      parameter :filter_trending, 'Filter out truly trending ideas', required: false

      describe do
        before do
          factories = %i[idea idea idea proposal idea idea idea]
          locations = [[51.044039, 3.716964], [50.845552, 4.357355], [50.640255, 5.571848], [50.950772, 4.308304], [51.215929, 4.422602], [50.453848, 3.952217], [-27.148983, -109.424659]]
          placenames = ['Ghent', 'Brussels', 'Liège', 'Meise', 'Antwerp', 'Mons', 'Hanga Roa']
          @ideas = factories.zip(locations, placenames).map do |factory, location, placename|
            create(
              factory,
              location_point_geojson: { 'type' => 'Point', 'coordinates' => location },
              title_multiloc: { 'en' => placename }
            )
          end
        end

        example 'List all inputs markers within a bounding box' do
          do_request(bounding_box: '[51.208758,3.224363,50.000667,5.715281]') # Bruges-Bastogne

          expect(status).to eq(200)
          json_response = json_parse(response_body)
          expect(json_response[:data].size).to eq 5
          expect(json_response[:data].map { |d| d.dig(:attributes, :title_multiloc, :en) }.sort).to match %w[Ghent Brussels Liège Meise Mons].sort
        end

        example 'List all inputs markers in a phase of a project', document: false do
          pr = create(:project_with_phases)
          ph1 = pr.phases.first
          ph2 = pr.phases.second
          create(:idea, phases: [ph1], project: pr)
          i2 = create(:idea, phases: [ph2], project: pr)
          i3 = create(:idea, phases: [ph1, ph2], project: pr)

          do_request phase: ph2.id
          json_response = json_parse(response_body)
          expect(json_response[:data].size).to eq 2
          expect(json_response[:data].pluck(:id)).to contain_exactly(i2.id, i3.id)
        end
      end
    end

    get 'web_api/v1/ideas/as_xlsx' do
      parameter :project, 'Filter by project', required: false
      parameter :ideas, 'Filter by a given list of idea ids', required: false

      describe do
        before do
          @user = create(:admin)
          header_token_for @user

          @ideas = %w[published published draft published published published].map do |ps|
            create(:idea, publication_status: ps)
          end
        end

        example_request 'XLSX export' do
          expect(status).to eq 200
        end

        describe do
          before do
            @project = create(:single_phase_ideation_project)
            @selected_ideas = @ideas.select(&:published?).shuffle.take 3
            @selected_ideas.each do |idea|
              idea.update! project: @project
            end
          end

          let(:project) { @project.id }

          example_request 'XLSX export by project' do
            expect(status).to eq 200
            worksheet = RubyXL::Parser.parse_buffer(response_body).worksheets[0]
            expect(worksheet.count).to eq(@selected_ideas.size + 1)
          end
        end

        describe do
          before do
            @selected_ideas = @ideas.select(&:published?).shuffle.take 2
          end

          let(:ideas) { @selected_ideas.map(&:id) }

          example_request 'XLSX export by idea ids' do
            expect(status).to eq 200
            worksheet = RubyXL::Parser.parse_buffer(response_body).worksheets[0]
            expect(worksheet.count).to eq(@selected_ideas.size + 1)
          end
        end

        context 'when the user moderates the project' do
          before do
            @project = create(:project)
            @user = create(:project_moderator, projects: [@project])
            header_token_for(@user)
          end

          let(:project) { @project.id }

          example 'XLSX export', document: false do
            do_request
            expect(status).to eq 200
          end
        end

        context 'when the user moderates another project' do
          before do
            @project = create(:project)
            @user = create(:project_moderator, projects: [create(:project)])
            header_token_for(@user)
          end

          let(:project) { @project.id }

          example '[error] XLSX export', document: false do
            do_request
            expect(status).to eq 401
          end
        end

        context 'when a moderator exports all comments' do
          before do
            @project = create(:project)

            @ideas = create_list(:idea, 3, project: @project)
            @unmoderated_idea = create(:idea)

            @user = create(:project_moderator, projects: [@project])
            header_token_for(@user)
          end

          example 'XLSX export', document: false do
            do_request
            assert_status 200

            worksheet = RubyXL::Parser.parse_buffer(response_body).worksheets[0]
            ideas_ids = worksheet.drop(1).collect { |row| row[0].value }

            expect(ideas_ids).to match_array @ideas.pluck(:id)
            expect(ideas_ids).not_to include(@unmoderated_idea.id)
          end
        end

        describe 'when resident' do
          before { resident_header_token }

          example '[error] XLSX export', document: false do
            do_request
            assert_status 401
          end
        end
      end
    end

    get 'web_api/v1/ideas/survey_submissions' do
      describe do
        before do
          @project = create(:single_phase_native_survey_project)
          @idea = create(:native_survey_response, project: @project, author: @user)
          @idea_another_user = create(:native_survey_response, project: @project)
        end

        example_request 'List all survey submissions of user' do
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response[:data].pluck(:id)).to eq [@idea.id]
        end
      end
    end

    get 'web_api/v1/ideas/filter_counts' do
      describe do
        before do
          @t1 = create(:input_topic)
          @t2 = create(:input_topic)
          @project = create(:single_phase_ideation_project, input_topics: [@t1, @t2])

          @s1 = create(:idea_status)
          @s2 = create(:idea_status)
          @i1 = create(:idea, project: @project, input_topics: [@t1, @t2], idea_status: @s1)
          @i2 = create(:idea, project: @project, input_topics: [@t1], idea_status: @s2)
          @i3 = create(:idea, project: @project, input_topics: [@t2], idea_status: @s2)
          @i4 = create(:idea, project: @project, input_topics: [], idea_status: @s2)
          create(:idea, input_topics: [@t1, @t2], idea_status: @s1, project: create(:project, input_topics: [@t1, @t2]))

          # a1 -> 3
          # a2 -> 1
          # t1 -> 2
          # t2 -> 2
          # s1 -> 1
          # s2 -> 3
        end

        parameter :input_topics, 'Filter by topics (OR)', required: false
        parameter :projects, 'Filter by projects (OR)', required: false
        parameter :phase, 'Filter by project phase', required: false
        parameter :author, 'Filter by author (user id)', required: false
        parameter :idea_status, 'Filter by status (idea status id)', required: false
        parameter :custom_field_answers, 'Filter by answers to public choice questions: { field_id: [option_key, ...] } (OR within a question, AND across questions)', required: false
        parameter :search, 'Filter by searching in title and body', required: false
        parameter :publication_status, 'Return only ideas with the specified publication status; returns all pusblished ideas by default', required: false
        parameter :project_publication_status, "Filter by project publication_status. One of #{AdminPublication::PUBLICATION_STATUSES.join(', ')}", required: false
        parameter :feedback_needed, 'Filter out ideas that need feedback', required: false
        parameter :filter_trending, 'Filter out truly trending ideas', required: false

        parameter :content_warnings, 'Filter to inputs with active inappropriate-content flags in moderatable projects', required: false
        parameter :added_by_participants, 'Filter to inputs from resident accounts in moderatable projects', required: false
        parameter :channels, 'Filter to inputs in moderatable projects given through one of these channels', required: false

        let(:projects) { [@project.id] }

        describe 'channel counts' do
          before do
            @i1.update!(channel: 'paper')
            @i2.update!(channel: 'email')
          end

          example 'Count inputs per channel for a moderator, ignoring the channel filter' do
            header_token_for create(:project_moderator, projects: [@project])

            do_request(channels: %w[paper])

            assert_status 200
            json_attributes = json_parse(response_body).dig(:data, :attributes)
            expect(json_attributes[:channel]).to eq({ online: 2, paper: 1, email: 1 })
            expect(json_attributes[:total]).to eq 1
          end

          example 'Leave out the channel counts for a resident', document: false do
            do_request

            assert_status 200
            expect(json_parse(response_body).dig(:data, :attributes)).not_to have_key(:channel)
          end
        end

        describe 'counts of what Auto-tag found' do
          before do
            @i1.update_columns(sentiment: 'positive', language: 'nl', controversial: true)
            @i2.update_columns(sentiment: 'negative', language: 'nl', controversial: false)
          end

          example 'Count inputs per sentiment, language and controversial for a moderator' do
            header_token_for create(:project_moderator, projects: [@project])

            do_request(sentiments: %w[positive])

            assert_status 200
            json_attributes = json_parse(response_body).dig(:data, :attributes)
            expect(json_attributes[:sentiment]).to eq({ positive: 1, negative: 1 })
            expect(json_attributes[:language]).to eq({ nl: 1 })
            expect(json_attributes[:controversial].transform_keys(&:to_s)).to eq('true' => 1)
            expect(json_attributes[:total]).to eq 1
          end

          example 'Leave them out for a resident', document: false do
            do_request

            assert_status 200
            expect(json_parse(response_body).dig(:data, :attributes).keys).not_to include(:sentiment, :language, :controversial)
          end
        end

        example 'Counts flagged inputs in the requested phase' do
          header_token_for create(:project_moderator, projects: [@project])
          create(:inappropriate_content_flag, flaggable: @i1)
          create(:inappropriate_content_flag, flaggable: @i2, deleted_at: Time.current)
          create(:inappropriate_content_flag, flaggable: create(:idea))

          do_request(phase: @project.phases.first.id, content_warnings: true)

          assert_status 200
          expect(json_parse(response_body).dig(:data, :attributes, :total)).to eq 1
        end

        example_request 'List idea counts per filter option' do
          assert_status 200
          json_response = json_parse response_body
          expect(json_response.dig(:data, :type)).to eq 'filter_counts'
          json_attributes = json_response.dig(:data, :attributes)

          expect(json_attributes[:idea_status_id][@s1.id.to_sym]).to eq 1
          expect(json_attributes[:idea_status_id][@s2.id.to_sym]).to eq 3
          expect(json_attributes[:input_topic_id][@t1.id.to_sym]).to eq 2
          expect(json_attributes[:input_topic_id][@t2.id.to_sym]).to eq 2
          expect(json_attributes[:total]).to eq 4
        end

        example 'Topic counts ignore the topic filter' do
          do_request input_topics: [@t1.id]

          assert_status 200
          json_attributes = json_parse(response_body).dig(:data, :attributes)
          expect(json_attributes[:input_topic_id]).to eq({ @t1.id.to_sym => 2, @t2.id.to_sym => 2 })
          expect(json_attributes[:idea_status_id]).to eq({ @s1.id.to_sym => 1, @s2.id.to_sym => 1 })
          expect(json_attributes[:total]).to eq 2
        end

        example 'Status counts ignore the status filter' do
          do_request idea_status: @s2.id

          assert_status 200
          json_attributes = json_parse(response_body).dig(:data, :attributes)
          expect(json_attributes[:idea_status_id]).to eq({ @s1.id.to_sym => 1, @s2.id.to_sym => 3 })
          expect(json_attributes[:input_topic_id]).to eq({ @t1.id.to_sym => 1, @t2.id.to_sym => 1 })
          expect(json_attributes[:total]).to eq 3
        end

        describe 'answer counts' do
          let(:form) { create(:custom_form, participation_context: @project) }
          let(:phase) { @project.phases.first.id }

          example 'List idea counts per answer option of the public choice questions of the phase' do
            public_field = create(:custom_field_select, :with_options, resource: form, answers_visible_to: 'public', show_as_filter: true)
            private_field = create(:custom_field_select, :with_options, resource: form)
            disabled_field = create(:custom_field_select, :with_options, resource: form, answers_visible_to: 'public', show_as_filter: true, enabled: false)
            create(:custom_field_answer, answerable: @i1, custom_field: public_field, value: 'option1')
            create(:custom_field_answer, answerable: @i2, custom_field: public_field, value: 'option1')
            create(:custom_field_answer, answerable: @i3, custom_field: public_field, value: 'option2')
            create(:custom_field_answer, answerable: @i4, custom_field: private_field, value: 'option1')
            create(:custom_field_answer, answerable: @i4, custom_field: disabled_field, value: 'option1')

            do_request

            assert_status 200
            answer_counts = json_parse(response_body).dig(:data, :attributes, :custom_field_answers)
            expect(answer_counts).to eq({ public_field.id.to_sym => { option1: 2, option2: 1 } })
          end

          example 'Answer counts ignore the filter on their own question, not the one on other questions' do
            multiselect = create(:custom_field_multiselect, :with_options, resource: form, answers_visible_to: 'public', show_as_filter: true)
            select = create(:custom_field_select, :with_options, resource: form, answers_visible_to: 'public', show_as_filter: true)
            create(:custom_field_answer, answerable: @i1, custom_field: multiselect, value: %w[option1 option2])
            create(:custom_field_answer, answerable: @i2, custom_field: multiselect, value: ['option1'])
            create(:custom_field_answer, answerable: @i3, custom_field: multiselect, value: ['option1'])
            create(:custom_field_answer, answerable: @i4, custom_field: multiselect, value: ['option2'])
            create(:custom_field_answer, answerable: @i1, custom_field: select, value: 'option1')
            create(:custom_field_answer, answerable: @i2, custom_field: select, value: 'option1')
            create(:custom_field_answer, answerable: @i3, custom_field: select, value: 'option2')
            create(:custom_field_answer, answerable: @i4, custom_field: select, value: 'option2')

            do_request custom_field_answers: { multiselect.id => ['option1'] }

            assert_status 200
            json_attributes = json_parse(response_body).dig(:data, :attributes)
            expect(json_attributes[:custom_field_answers]).to eq({
              multiselect.id.to_sym => { option1: 3, option2: 2 },
              select.id.to_sym => { option1: 2, option2: 1 }
            })
            expect(json_attributes[:total]).to eq 3
          end

          example 'Without a phase there are no answer counts', document: false do
            create(:custom_field_select, :with_options, resource: form, answers_visible_to: 'public', show_as_filter: true)

            do_request phase: nil

            assert_status 200
            expect(json_parse(response_body).dig(:data, :attributes)).not_to have_key :custom_field_answers
          end
        end
      end
    end

    get 'web_api/v1/ideas/:id' do
      let(:project) { create(:single_phase_budgeting_project) }
      let(:idea) { create(:idea, project: project, phases: project.phases) }
      let!(:baskets) { create_list(:basket, 2, ideas: [idea], phase: project.phases.first) }
      let!(:input_topic) { create(:input_topic, project: project, ideas: [idea]) }
      let!(:user_reaction) { create(:reaction, user: @user, reactable: idea) }
      let!(:cosponsorship) { create(:cosponsorship, idea: idea, user: @user) }
      let(:id) { idea.id }

      example_request 'Get one idea by id' do
        expect(status).to eq 200
        json_response = json_parse(response_body)

        expect(json_response.dig(:data, :id)).to eq idea.id
        expect(json_response.dig(:data, :type)).to eq 'idea'
        expect(json_response.dig(:data, :attributes)).to include(
          slug: idea.slug,
          budget: idea.budget,
          action_descriptors: {
            editing_idea: {
              enabled: false,
              disabled_reason: 'not_author',
              future_enabled_at: nil
            },
            commenting_idea: {
              enabled: true,
              disabled_reason: nil,
              future_enabled_at: nil
            },
            reacting_idea: {
              enabled: false,
              disabled_reason: 'reacting_not_supported',
              cancelling_enabled: false,
              up: {
                enabled: false,
                disabled_reason: 'reacting_not_supported',
                future_enabled_at: nil
              },
              down: {
                enabled: false,
                disabled_reason: 'reacting_not_supported',
                future_enabled_at: nil
              }
            },
            comment_reacting_idea: {
              enabled: true,
              disabled_reason: nil,
              future_enabled_at: nil
            },
            voting: {
              enabled: true,
              disabled_reason: nil,
              future_enabled_at: nil
            }
          }
        )
        expect(json_response.dig(:data, :relationships)).to include(
          input_topics: {
            data: [{ id: input_topic.id, type: 'input_topic' }]
          },
          author: { data: { id: idea.author_id, type: 'user' } },
          idea_status: { data: { id: idea.idea_status_id, type: 'idea_status' } },
          user_reaction: { data: { id: user_reaction.id, type: 'reaction' } },
          cosponsors: { data: [{ id: cosponsorship.user_id, type: 'user' }] }
        )
      end
    end

    get 'web_api/v1/ideas/:id/as_xlsx' do
      let!(:project) { create(:single_phase_native_survey_project) }
      let!(:extra_field_key) { 'new_custom_field_name1' }
      let!(:extra_field_answer) { 'new_custom_field_value1' }
      let!(:form) { create(:custom_form, participation_context: project.phases.first) }
      let!(:text_field) { create(:custom_field_text, key: extra_field_key, required: true, resource: form) }
      let!(:idea) do
        create(:native_survey_response, project: project, author: @user, custom_field_answers: [
          build(:custom_field_answer, custom_field: text_field, value: extra_field_answer)
        ])
      end
      let!(:id) { idea.id }

      example_request 'Export one idea by id' do
        expect(status).to eq 200
        worksheet = RubyXL::Parser.parse_buffer(response_body).worksheets[0]

        flat_values = worksheet.map { |r| r.cells.map(&:value) }
        question_title = flat_values[0][1]
        expect(question_title).to eq text_field.title_multiloc['en']

        question_answer = flat_values[1][1]
        expect(question_answer).to eq extra_field_answer
      end

      example 'Export one idea by id leaves out the participant location and device', document: false do
        SettingsService.new.activate_feature!('participation_location_tracking')
        SettingsService.new.activate_feature!('participation_device_tracking')
        project.update!(track_participation_location: true, track_participation_device: true)
        create(:participation_location, trackable: idea, city: 'Brussels')
        create(:participation_device, trackable: idea)

        do_request
        headers = RubyXL::Parser.parse_buffer(response_body).worksheets[0][0].cells.map(&:value)
        expect(headers).not_to include('Participant city', 'Participant device ID')
      end

      describe 'Errors' do
        let(:other_idea) { create(:native_survey_response, project: project) }
        let(:id) { other_idea.id }

        example '[error] Export an idea by id of which you are not the author', document: false do
          do_request id: other_idea.id
          expect(status).to eq 401
        end
      end
    end

    get 'web_api/v1/ideas/:id' do
      describe 'when the idea is a draft' do
        let(:project) { create(:single_phase_ideation_project) }
        let(:author) { @user }
        let!(:idea) do
          create(:idea, project: project, phases: project.phases, author: author, publication_status: 'draft')
        end
        let(:id) { idea.id }

        example_request 'Get your own draft idea by id' do
          assert_status 200
          expect(response_data[:id]).to eq idea.id
        end

        context 'when the user is not the author' do
          let(:author) { create(:user) }

          example_request '[error] Get a draft idea of another resident', document: false do
            assert_status 401
          end
        end
      end
    end

    get 'web_api/v1/ideas/by_slug/:slug' do
      let(:idea) { create(:idea) }
      let(:slug) { idea.slug }

      example_request 'Get one idea by slug' do
        expect(status).to eq 200
        json_response = json_parse(response_body)
        expect(json_response.dig(:data, :id)).to eq idea.id
      end

      describe do
        let(:slug) { 'unexisting-idea' }

        example '[error] Get an unexisting idea', document: false do
          do_request
          expect(status).to eq 404
        end
      end
    end

    get 'web_api/v1/ideas/draft/:phase_id' do
      let(:phase) do
        phase = create(:native_survey_phase, with_permissions: true)
        permission = phase.permissions.find_by(action: 'posting_idea')
        permission.update!(custom_fields_behavior: 'custom')
        permission.permissions_custom_fields = [
          create(:permissions_custom_field, custom_field: create(:custom_field, key: 'gender'))
        ]
        create(:custom_field, resource: create(:custom_form, participation_context: phase), key: 'field')

        phase
      end

      let(:phase_id) { phase.id }

      context 'idea authored by user' do
        let!(:idea) do
          field = phase.custom_form.custom_fields.find_by!(key: 'field')
          create(
            :native_survey_response,
            project: phase.project,
            author: @user, publication_status:
            'draft',
            custom_field_answers: [build(:custom_field_answer, custom_field: field, value: 'value')]
          )
        end

        example_request 'Get a single draft idea by phase' do
          assert_status 200
          expect(response_data[:id]).to eq idea.id
          expect(response_data[:attributes]).to include(field: 'value')
        end

        context 'when user data in the survey form is enabled' do
          example 'Get a single draft idea by phase including user data' do
            phase.permissions.find_by(action: 'posting_idea').update!(user_fields_in_form: true)
            do_request
            assert_status 200
            expect(response_data[:id]).to eq idea.id
          end
        end
      end

      context 'Idea authored by another user' do
        let!(:idea) { create(:idea, project: phase.project, phases: [phase], creation_phase: phase, publication_status: 'draft') }

        example '[empty idea] No draft ideas for current user', document: false do
          do_request
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :id)).to be_nil
        end
      end

      context 'Idea is not draft' do
        let!(:idea) { create(:idea, project: phase.project, phases: [phase], author: @user) }

        example '[empty idea] No draft ideas', document: false do
          do_request
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :id)).to be_nil
        end
      end

      context 'Idea is not native survey' do
        let!(:idea) { create(:idea, project: phase.project, phases: [phase], author: @user, publication_status: 'draft') }

        example '[empty idea] No native survey idea found', document: false do
          do_request
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :id)).to be_nil
        end
      end

      context 'User is not logged in' do
        let!(:idea) { create(:idea, project: phase.project, phases: [phase], author: @user, publication_status: 'draft') }

        example '[empty idea] User not logged in', document: false do
          header 'Cookie', nil
          do_request
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :id)).to be_nil
        end
      end
    end

    post 'web_api/v1/phases/:phase_id/inputs/similar' do
      with_options scope: :idea do
        parameter :id, 'The identifier of the idea being edited (for exclusion from results)'
        parameter :title_multiloc, 'Multi-locale field with the idea title', extra: 'Maximum 100 characters'
        parameter :body_multiloc, 'Multi-locale field with the idea body', extra: 'Required if not draft'
      end
      with_options scope: :page do
        parameter :number, 'Page number'
        parameter :size, 'Number of ideas per page'
      end

      let(:project) { create(:project_with_active_ideation_phase) }
      let(:phase_id) { project.phases.first.id }
      let(:idea) { create(:idea, project:) }
      let(:title_multiloc) { { 'en' => 'My similar idea' } }
      let(:embeddings) { JSON.parse(File.read('spec/fixtures/word_embeddings.json')) }
      let!(:idea_pizza) { create(:embeddings_similarity, embedding: embeddings['pizza'], embeddable: create(:idea, project:)).embeddable }
      let!(:idea_burger) { create(:embeddings_similarity, embedding: embeddings['burger'], embeddable: create(:idea, project:)).embeddable }
      let!(:idea_moon) { create(:embeddings_similarity, embedding: embeddings['moon'], embeddable: create(:idea, project:)).embeddable }
      let!(:idea_bats) { create(:embeddings_similarity, embedding: embeddings['bats'], embeddable: create(:idea, project:)).embeddable }

      describe do
        before do
          allow_any_instance_of(CohereMultilingualEmbeddings).to receive(:embedding) do
            embeddings['pizza']
          end

          SettingsService.new.activate_feature! 'input_iq'
          project.phases.first&.update!(similarity_threshold_title: 0.3, similarity_threshold_body: 0.0)
        end

        example_request 'Get similar ideas' do
          assert_status 200
          expect(json_parse(response_body)[:data].pluck(:id)).to eq [idea_pizza.id]
        end

        example 'Caches the text embedding, but not the response', :clear_cache do
          cohere = instance_double(CohereMultilingualEmbeddings)
          allow(CohereMultilingualEmbeddings).to receive(:new).and_return(cohere)
          expect(cohere).to receive(:embedding).once.and_return(embeddings['pizza'])

          do_request
          assert_status 200
          expect(json_parse(response_body)[:data].pluck(:id)).to eq [idea_pizza.id]

          idea_pizza2 = create(:embeddings_similarity, embedding: embeddings['pizza'], embeddable: create(:idea, project:)).embeddable
          do_request
          assert_status 200
          expect(json_parse(response_body)[:data].pluck(:id)).to contain_exactly(idea_pizza.id, idea_pizza2.id)
        end

        example 'Does not serve the response of a signed-in user to a visitor', :clear_cache do
          # A submitted (not yet published) idea is only visible to its author.
          submitted_idea = create(:idea, project:, author: user, publication_status: 'submitted')
          create(:embeddings_similarity, embedding: embeddings['pizza'], embeddable: submitted_idea)

          # The author sees their submitted idea
          do_request
          assert_status 200
          json_response = json_parse(response_body)
          expect(json_response[:data].pluck(:id)).to include(submitted_idea.id)

          # A visitor making the same request does not
          header 'Cookie', nil
          do_request
          assert_status 200
          json_response = json_parse(response_body)
          expect(json_response[:data].pluck(:id)).not_to include(submitted_idea.id)
          expect(json_response[:included].pluck(:id)).not_to include(user.id)
        end

        example 'Does not serve the response of an admin to a resident', :clear_cache do
          header_token_for create(:admin)
          do_request
          assert_status 200
          json_response = json_parse(response_body)
          pizza_author = json_response[:included].find { |r| r[:type] == 'user' && r[:id] == idea_pizza.author_id }
          expect(pizza_author[:attributes]).to include(:email)

          header_token_for user
          do_request
          assert_status 200
          json_response = json_parse(response_body)
          pizza_author = json_response[:included].find { |r| r[:type] == 'user' && r[:id] == idea_pizza.author_id }
          expect(pizza_author[:attributes]).not_to include(:email)
        end

        example 'Fetches the similarity thresholds from the corresponding phase' do
          expect_any_instance_of(SimilarIdeasService).to receive(:similar_ideas).with(
            title_threshold: 0.3,
            body_threshold: 0.0,
            scope: anything,
            limit: 5
          ).and_call_original
          do_request
          assert_status 200
        end

        example 'Excludes ideas outside the project or not visible to the current user' do
          idea_outside_project = create(:embeddings_similarity, embedding: embeddings['pizza'], embeddable: create(:idea, project: create(:project))).embeddable
          idea_outside_scope = create(:embeddings_similarity, embedding: embeddings['pizza'], embeddable: create(:idea, project:, publication_status: 'draft')).embeddable
          do_request
          assert_status 200
          expect(json_parse(response_body)[:data].pluck(:id)).to eq [idea_pizza.id]
          expect(json_parse(response_body)[:data].pluck(:id)).not_to include(idea_outside_project.id)
          expect(json_parse(response_body)[:data].pluck(:id)).not_to include(idea_outside_scope.id)
        end

        example 'Excludes the current idea when editing' do
          current_idea = create(:idea, project:)
          create(:embeddings_similarity, embedding: embeddings['pizza'], embeddable: current_idea)

          # Create another similar idea that should be included in results
          another_similar_idea = create(:idea, project:)
          create(:embeddings_similarity, embedding: embeddings['pizza'], embeddable: another_similar_idea)

          # When editing current_idea, it should be excluded from results
          # but other similar ideas should still be included
          do_request(idea: {
            id: current_idea.id,
            title_multiloc: { 'en' => 'My similar idea' },
            body_multiloc: { 'en' => 'This is the body of my similar idea' }
          })
          assert_status 200
          expect(json_parse(response_body)[:data].pluck(:id)).to include(idea_pizza.id, another_similar_idea.id)
          expect(json_parse(response_body)[:data].pluck(:id)).not_to include(current_idea.id)
        end

        context 'when the phase in the path is not the current phase' do
          let(:project) { create(:project) }
          let!(:past_phase) { create(:phase, project:, start_at: 2.weeks.ago, end_at: 1.week.ago, similarity_threshold_title: 0.7, similarity_threshold_body: 0.4) }
          let!(:future_phase) { create(:phase, project:, start_at: 1.week.from_now, end_at: 2.weeks.from_now, similarity_threshold_title: 0.5, similarity_threshold_body: 0.3) }
          let(:phase_id) { future_phase.id }

          example 'Gets the thresholds from the corresponding phase' do
            expect_any_instance_of(SimilarIdeasService).to receive(:similar_ideas).with(
              title_threshold: 0.5,
              body_threshold: 0.3,
              scope: anything,
              limit: anything
            ).and_call_original

            do_request
            assert_status 200
          end
        end
      end
    end

    delete 'web_api/v1/ideas/:id' do
      let(:id) { input.id }

      context 'when the idea belongs to a phase' do
        let!(:input) { create(:idea, author: user, project: project, publication_status: 'published') }
        let(:project) { create(:project_with_phases) }
        let(:phase) { project.phases.first }

        before do
          allow_any_instance_of(IdeaPolicy).to receive(:destroy?).and_return(true)
          input.update!(phases: [phase])
        end

        example 'the count starts at 1' do
          expect(phase.reload.ideas_count).to eq 1
        end

        example_request 'Delete an idea' do
          expect(response_status).to eq 200
          expect { Idea.find(id) }.to raise_error(ActiveRecord::RecordNotFound)
          expect(project.reload.ideas_count).to eq 0
          expect(phase.reload.ideas_count).to eq 0
        end
      end

      describe do
        let(:input) { create(:proposal, author: user) }

        example_request 'Delete a proposal' do
          assert_status 200
          expect { Idea.find(id) }.to raise_error(ActiveRecord::RecordNotFound)
        end
      end

      context 'when a voting context' do
        let(:project) { create(:single_phase_budgeting_project) }
        let(:input) { create(:idea, project: project, phases: project.phases) }

        example_request '[error] Normal resident cannot delete an idea in a voting context', document: false do
          assert_status 401
          expect(json_parse(response_body)).to include_response_error(:base, 'Unauthorized!')
        end
      end
    end
  end

  context 'when not logged in' do
    let(:user) { create(:user) }
    let(:project) { create(:single_phase_proposals_project) }

    let(:ineligible_proposal) do
      create(
        :idea,
        project: project,
        phases: project.phases,
        idea_status: create(:proposals_status, code: 'ineligible')
      )
    end

    let(:expired_proposal) do
      create(
        :idea,
        project: project,
        phases: project.phases,
        idea_status: create(:proposals_status, code: 'expired')
      )
    end

    let(:proposed_proposal) do
      create(
        :idea,
        project: project,
        phases: project.phases,
        idea_status: create(:proposals_status, code: 'proposed')
      )
    end

    let(:upvote_disabled_reason) do
      response_data.dig(
        :attributes,
        :action_descriptors,
        :reacting_idea,
        :up,
        :disabled_reason
      )
    end

    get 'web_api/v1/ideas/by_slug/:slug' do
      example 'Includes reacting_not_allowed in response when ineligible' do
        do_request slug: ineligible_proposal.slug

        expect(status).to eq 200
        expect(upvote_disabled_reason).to eq 'reacting_not_allowed'
      end

      example 'Includes reacting_not_allowed in response when expired' do
        do_request slug: expired_proposal.slug

        expect(status).to eq 200
        expect(upvote_disabled_reason).to eq 'reacting_not_allowed'
      end

      example 'Includes user_not_signed_in in response when proposed' do
        do_request slug: proposed_proposal.slug

        expect(status).to eq 200
        expect(upvote_disabled_reason).to eq 'user_not_signed_in'
      end
    end
  end
end
