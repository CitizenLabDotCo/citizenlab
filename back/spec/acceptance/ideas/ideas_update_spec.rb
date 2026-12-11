require 'rails_helper'
require 'rspec_api_documentation/dsl'

def public_input_params(spec)
  spec.parameter :title_multiloc, 'Multi-locale field with the idea title', extra: 'Maximum 100 characters', scope: :idea
  spec.parameter :body_multiloc, 'Multi-locale field with the idea body', extra: 'Required if not draft', scope: :idea
  spec.parameter :topic_ids, 'Array of ids of the associated topics', scope: :idea
  spec.parameter :location_point_geojson, 'A GeoJSON point that situates the location the idea applies to', scope: :idea
  spec.parameter :location_description, 'A human readable description of the location the idea applies to', scope: :idea
  spec.parameter :idea_images_attributes, 'an array of base64 images to create', scope: :idea
  spec.parameter :idea_files_attributes, 'an array of base64 files to create', scope: :idea
end

resource 'Ideas' do
  explanation 'Proposals from citizens to the city.'

  before { header 'Content-Type', 'application/json' }

  patch 'web_api/v1/ideas/:id' do
    with_options scope: :idea do
      parameter :project_id, 'The id of the project that hosts the idea'
      parameter :phase_ids, 'The phases the idea is part of, defaults to the current only, only allowed by admins'
      parameter :author_id, 'The user id of the user owning the idea. This can only be specified by moderators and is inferred from the JWT token for residents.'
      parameter :publication_status, "Either #{Idea::PUBLICATION_STATUSES.join(', ')}"
      parameter :anonymous, 'Post this idea anonymously'
      parameter :manual_votes_amount, 'The amount of collected offline votes of the idea. Only allowed for moderators.'
    end
    ValidationErrorHelper.new.error_fields(self, Idea)
    response_field :ideas_phases, "Array containing objects with signature { error: 'invalid' }", scope: :errors
    response_field :base, "Array containing objects with signature { error: #{Permissions::PhasePermissionsService::POSTING_DENIED_REASONS.values.join(' | ')} }", scope: :errors

    let(:id) { input.id }

    context 'in an ideation phase' do
      public_input_params(self)
      with_options scope: :idea do
        parameter :proposed_budget, 'The budget needed to realize the idea, as proposed by the author'
        parameter :budget, 'The budget needed to realize the idea, as determined by the city'
      end

      let(:project) { create(:single_phase_ideation_project) }
      let(:input) { create(:idea, project: project, phases: project.phases) }

      context 'when author' do
        before { header_token_for(author) }

        let(:author) { input.author }

        let(:location_point_geojson) { { type: 'Point', coordinates: [51.4365635, 3.825930459] } }
        let(:location_description) { 'Watkins Road 8' }
        let(:title_multiloc) { { 'en' => 'Changed title' } }
        let(:topic_ids) { create_list(:input_topic, 2, project: project).map(&:id) }

        example_request 'Update an idea' do
          assert_status 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :attributes, :title_multiloc, :en)).to eq 'Changed title'
          expect(json_response.dig(:data, :relationships, :input_topics, :data).pluck(:id)).to match_array topic_ids
          expect(input.ideas_input_topics.pluck(:source)).to eq %w[resident resident]
          expect(json_response.dig(:data, :attributes, :location_point_geojson)).to eq location_point_geojson
          expect(json_response.dig(:data, :attributes, :location_description)).to eq location_description
        end

        context 'when the idea has an internal tag' do
          let(:internal_tag) { create(:input_topic, project: project, internal: true) }
          let(:other_internal_tag) { create(:input_topic, project: project, internal: true) }
          let(:topic_ids) { [create(:input_topic, project: project).id, other_internal_tag.id] }

          before { input.input_topics << internal_tag }

          example 'Update the topics without seeing or changing the internal tags', document: false do
            do_request

            assert_status 200
            expect(response_data.dig(:relationships, :input_topics, :data).pluck(:id)).to eq [topic_ids.first]
            expect(input.reload.input_topic_ids).to contain_exactly(topic_ids.first, internal_tag.id)
          end
        end

        describe do
          let(:publication_status) { 'published' }

          example_request 'Change the publication status' do
            assert_status 200
            json_response = json_parse response_body
            expect(json_response.dig(:data, :attributes, :publication_status)).to eq 'published'
          end
        end

        context 'when body_multiloc contains images' do
          let(:body_multiloc) { { 'en' => html_with_base64_image } }

          it_behaves_like 'updates record with text images',
            model_class: Idea,
            field: :body_multiloc
        end

        describe do
          let(:idea_status_id) { create(:idea_status).id }

          example '[error] Change the idea status', document: false do
            do_request
            assert_status 200
            json_response = json_parse response_body
            expect(json_response.dig(:data, :relationships, :idea_status, :data, :id)).to eq input.idea_status_id
          end
        end

        example 'Check for the automatic creation of a like by the author when the publication status of an idea is updated from draft to published', document: false do
          input.update! publication_status: 'draft'
          do_request idea: { publication_status: 'published' }
          json_response = json_parse response_body
          new_idea = Idea.find json_response.dig(:data, :id)
          expect(new_idea.reactions.size).to eq 1
          expect(new_idea.reactions[0].mode).to eq 'up'
          expect(new_idea.reactions[0].user.id).to eq author.id
          expect(json_response.dig(:data, :attributes, :likes_count)).to eq 1
        end

        example '[error] Update an idea when there is a posting disabled reason' do
          expect_any_instance_of(Permissions::PhasePermissionsService)
            .to receive(:denied_reason_for_action).with('editing_idea').and_return('i_dont_like_you')

          do_request

          assert_status 401
          expect(json_parse(response_body)).to include_response_error(:base, 'i_dont_like_you')
        end

        describe 'Values for disabled fields are ignored' do
          let(:proposed_budget) { 12_345 }

          example 'Update an idea with values for disabled fields', document: false do
            do_request
            assert_status 200
            json_response = json_parse(response_body)
            expect(json_response.dig(:data, :attributes, :title_multiloc, :en)).to eq 'Changed title'
            # proposed_budget is disabled, so its given value was ignored.
            expect(json_response.dig(:data, :attributes, :proposed_budget)).to eq input.proposed_budget
            expect(json_response.dig(:data, :relationships, :input_topics, :data).pluck(:id)).to match_array topic_ids
            expect(json_response.dig(:data, :attributes, :location_point_geojson)).to eq location_point_geojson
            expect(json_response.dig(:data, :attributes, :location_description)).to eq location_description
          end
        end

        describe do
          let(:topic_ids) { [] }

          example 'Remove the topics', document: false do
            input.input_topics = create_list :input_topic, 2, project: project
            do_request
            assert_status 200
            json_response = json_parse response_body
            expect(json_response.dig(:data, :relationships, :input_topics, :data).pluck(:id)).to match_array topic_ids
          end
        end

        describe do
          let(:previous_budget) { input.budget }
          let(:budget) { previous_budget + 10 }

          example '[error] Change the participatory budget', document: false do
            do_request
            assert_status 200
            json_response = json_parse response_body
            expect(json_response.dig(:data, :attributes, :budget)).to eq previous_budget
          end
        end

        describe 'Changing an idea to anonymous' do
          let(:anonymous) { true }

          before { project.phases.first.update! allow_anonymous_participation: true }

          example 'Change an idea to anonymous as a non-admin', document: false do
            do_request
            assert_status 200
            expect(response_data.dig(:attributes, :anonymous)).to be true
          end
        end

        describe 'Changing an author' do
          let(:author_id) { create(:user).id }

          example 'author_id parameter is ignored as a non-admin', document: false do
            do_request
            assert_status 200
            expect(response_data.dig(:relationships, :author, :data, :id)).not_to eq author_id
          end
        end

        describe 'prescreening' do
          before_all { SettingsService.new.activate_feature!('prescreening_ideation') }

          let!(:proposed_status) { create(:idea_status_proposed) }

          let(:phase) { create(:phase, :ongoing, prescreening_mode: prescreening_mode) }
          let(:input) { create(:idea, phases: [phase], idea_status: proposed_status) }
          let(:title_multiloc) { { 'en' => 'Changed title' } }

          context 'when prescreening_mode is all' do
            let(:prescreening_mode) { 'all' }

            example '[error] Author cannot edit a published idea after screening', document: false do
              do_request

              assert_status 401
              expect(json_response_body).to include_response_error(:base, 'published_after_screening')
            end
          end

          context 'when prescreening_mode is flagged_only' do
            before_all { SettingsService.new.activate_feature!('flag_inappropriate_content') }

            let(:prescreening_mode) { 'flagged_only' }

            example 'Author can edit a published idea in flagged_only mode', document: false do
              do_request

              assert_status 200
              expect(response_data.dig(:attributes, :title_multiloc, :en)).to eq('Changed title')
            end
          end
        end

        # A phase can carry a prescreening_mode on a platform without the feature: tenant
        # templates and project copies bring the value across from platforms that have it.
        # The mode must not restrict the author where screening never applied.
        context 'when prescreening_mode is all but the prescreening_ideation feature is disabled' do
          let!(:proposed_status) { create(:idea_status_proposed) }

          let(:phase) { create(:phase, :ongoing, prescreening_mode: 'all') }
          let(:input) { create(:idea, phases: [phase], idea_status: proposed_status) }
          let(:title_multiloc) { { 'en' => 'Changed title' } }

          example 'Author can edit a published idea', document: false do
            do_request

            assert_status 200
            expect(response_data.dig(:attributes, :title_multiloc, :en)).to eq('Changed title')
          end

          # The screening restriction is keyed on the phase the input was created in, so it
          # also lifts for inputs of a phase that has since ended.
          context 'and the screened phase has ended, but the project has a current phase' do
            let(:project) { create(:project) }
            let!(:phase) do
              create(
                :phase,
                project: project,
                prescreening_mode: 'all',
                start_at: Time.zone.today - 30.days,
                end_at: Time.zone.today - 10.days
              )
            end
            let!(:current_phase) do
              create(:phase, project: project, start_at: Time.zone.today - 9.days, end_at: Time.zone.today + 10.days)
            end

            example 'Author can edit a published idea', document: false do
              do_request

              assert_status 200
              expect(response_data.dig(:attributes, :title_multiloc, :en)).to eq('Changed title')
            end
          end

          # Editing is denied for want of a current phase, before screening is ever considered,
          # so a project that has ended gives the author nothing back.
          context 'and the project has ended' do
            let(:phase) do
              create(:phase, prescreening_mode: 'all', start_at: Time.zone.today - 30.days, end_at: Time.zone.today - 10.days)
            end

            example '[error] Author cannot edit a published idea', document: false do
              do_request

              assert_status 401
              expect(json_response_body).to include_response_error(:base, 'project_inactive')
            end
          end
        end
      end

      context 'when admin' do
        with_options scope: :idea do
          parameter :idea_status_id, 'The status of the idea, only allowed for admins'
          parameter :assignee_id, 'The user id of the admin that takes ownership. Only allowed for admins.' # Tested in separate engine
        end

        before { header_token_for(admin) }

        let(:admin) { create(:admin) }

        describe do
          before do
            project.update! input_topics: create_list(:input_topic, 2, project:)
            input.update! input_topics: project.input_topics
          end

          let(:project_id) { create(:project, input_topics: [project.input_topics.first]).id }
          let(:phase_ids) { [] }

          example_request 'Change the project' do
            assert_status 200
            json_response = json_parse response_body
            expect(json_response.dig(:data, :relationships, :project, :data, :id)).to eq project_id

            expect(input.reload).to be_valid
          end
        end

        example 'Move the idea to a project with another form and edit it, keeping answers to questions the new form does not have', document: false do
          source_form = create(:custom_form, :with_default_fields, participation_context: project)
          shared_field = create(:custom_field_text, resource: source_form, key: 'shared')
          only_here_field = create(:custom_field_text, resource: source_form, key: 'only_here')
          input.custom_field_answers.create!(key: 'shared', value: 'kept', custom_field: shared_field)
          input.custom_field_answers.create!(key: 'only_here', value: 'also kept', custom_field: only_here_field)
          destination_project = create(:single_phase_ideation_project)
          destination_form = create(:custom_form, :with_default_fields, participation_context: destination_project)
          destination_shared_field = create(:custom_field_text, resource: destination_form, key: 'shared')

          do_request idea: { project_id: destination_project.id, phase_ids: [] }

          assert_status 200
          expect(input.reload.custom_field_answers.pluck(:key, :value, :custom_field_id)).to contain_exactly(
            ['shared', 'kept', destination_shared_field.id],
            ['only_here', 'also kept', only_here_field.id]
          )

          do_request idea: { title_multiloc: { 'en' => 'Changed title' }, publication_status: 'published' }

          assert_status 200
          expect(response_data.dig(:attributes, :title_multiloc, :en)).to eq 'Changed title'
          expect(response_data.dig(:attributes, :only_here)).to eq 'also kept'
          expect(input.reload.answer_for_key('only_here').custom_field_id).to eq only_here_field.id
        end

        context 'when the idea was moved from a project with another form' do
          let(:source_project) { create(:single_phase_ideation_project) }
          let(:source_form) { create(:custom_form, :with_default_fields, participation_context: source_project) }
          let(:source_field) { create(:custom_field_text, resource: source_form, key: 'only_there') }
          let(:answer) { input.answer_for_key('only_there') }

          before do
            create(:custom_form, :with_default_fields, participation_context: project)
            input.custom_field_answers.create!(key: 'only_there', value: 'kept', custom_field: source_field)
          end

          example 'Change the status of the idea', document: false do
            do_request idea: { idea_status_id: create(:idea_status).id }

            assert_status 200
            expect(answer.reload).to have_attributes(value: 'kept', custom_field_id: source_field.id)
          end

          example 'Move the idea back and edit it', document: false do
            do_request idea: { project_id: source_project.id, phase_ids: [] }
            assert_status 200

            do_request idea: { title_multiloc: { 'en' => 'Changed title' }, publication_status: 'published' }

            assert_status 200
            expect(answer.reload).to have_attributes(value: 'kept', custom_field_id: source_field.id)
          end
        end

        context 'when the form changed after the idea was answered' do
          let(:form) { create(:custom_form, :with_default_fields, participation_context: project) }
          let(:edit) { { title_multiloc: { 'en' => 'Changed title' }, publication_status: 'published' } }

          def remove_option(option)
            CustomFields::Options::DestroyService.new.destroy!(option)
          end

          context 'with a single choice question' do
            let(:field) { create(:custom_field_select, resource: form, key: 'transport') }
            let!(:bike) { create(:custom_field_option, custom_field: field, key: 'bike') }
            let!(:other) { create(:custom_field_option, custom_field: field, key: 'other', other: true) }

            example 'Edit an idea that chose the removed "Other" option', document: false do
              input.custom_field_answers.create!(key: 'transport', value: 'other', custom_field: field)
              input.custom_field_answers.create!(key: 'transport_other', value: 'Boat', custom_field: field)
              remove_option(other)

              do_request idea: edit

              assert_status 200
              expect(response_data.dig(:attributes, :title_multiloc, :en)).to eq 'Changed title'
            end

            example 'Choose another option after the "Other" option was removed', document: false do
              input.custom_field_answers.create!(key: 'transport', value: 'other', custom_field: field)
              input.custom_field_answers.create!(key: 'transport_other', value: 'Boat', custom_field: field)
              remove_option(other)

              do_request idea: edit.merge(transport: 'bike')

              assert_status 200
              expect(input.reload.answer_for_key('transport').value).to eq 'bike'
            end

            example 'Edit an idea that chose a deleted option', document: false do
              input.custom_field_answers.create!(key: 'transport', value: 'bike', custom_field: field)
              remove_option(bike)

              do_request idea: edit

              assert_status 200
              expect(response_data.dig(:attributes, :title_multiloc, :en)).to eq 'Changed title'
            end

            example '[error] Choose an option the question does not have', document: false do
              do_request idea: edit.merge(transport: 'car')

              assert_status 422
              error = json_response_body.dig(:errors, :custom_field_values, 0, :error)
              expect(error).to include(error: 'Enum', fragment: '#/transport')
            end

            example '[error] A refused answer leaves the rest of the update unapplied', document: false do
              do_request idea: { phase_ids: [], transport: 'car' }

              assert_status 422
              expect(input.reload.phase_ids).to eq project.phase_ids
            end
          end

          example 'Edit an idea with a follow-up answer after the follow-up was switched off', document: false do
            field = create(:custom_field_sentiment_linear_scale, resource: form, key: 'mood', ask_follow_up: true)
            input.custom_field_answers.create!(key: 'mood', value: 2, custom_field: field)
            input.custom_field_answers.create!(key: 'mood_follow_up', value: 'Too much traffic', custom_field: field)
            field.update!(ask_follow_up: false)

            do_request idea: edit

            assert_status 200
            expect(response_data.dig(:attributes, :title_multiloc, :en)).to eq 'Changed title'
          end
        end

        example 'Removing the author of a published idea', document: false do
          input.update! publication_status: 'published'
          do_request idea: { author_id: nil }
          assert_status 200
          expect(response_data.dig(:attributes, :author_id)).to be_nil
        end

        example 'Publishing an idea without author', document: false do
          input.update! publication_status: 'draft', author: nil
          do_request idea: { publication_status: 'published' }
          assert_status 200
          expect(response_data.dig(:attributes, :author_id)).to be_nil
        end

        describe 'draft ideas' do
          before { input.update! publication_status: 'draft' }

          context 'Editing an idea' do
            let(:title_multiloc) { { 'en' => 'Changed the title' } }

            example_request 'Can edit a draft idea' do
              assert_status 200
              expect(response_data[:attributes][:publication_status]).to eq 'draft'
              expect(response_data[:attributes][:title_multiloc][:en]).to eq 'Changed the title'
            end
          end

          context 'Publishing an idea' do
            let(:publication_status) { 'published' }

            example_request 'Can change an idea from draft to published' do
              assert_status 200
              expect(response_data[:attributes][:publication_status]).to eq 'published'
            end
          end
        end

        describe do
          let(:input) { create(:idea, project: project, phases: project.phases, idea_status: create(:idea_status)) }
          let!(:idea_status_id) { create(:idea_status_proposed).id }

          example_request 'Change the idea status' do
            assert_status 200
            json_response = json_parse response_body
            expect(json_response.dig(:data, :relationships, :idea_status, :data, :id)).to eq idea_status_id
          end
        end

        describe 'clearing location_point_geojson' do
          let(:input) do
            create(
              :idea,
              project: project,
              phases: project.phases,
              location_description: 'Old address',
              location_point_geojson: { 'type' => 'Point', 'coordinates' => [1.0, 2.0] }
            )
          end
          let(:location_description) { nil }
          let(:location_point_geojson) { nil }

          example 'admin clears the location by sending null for both attributes', document: false do
            do_request idea: { location_description: nil, location_point_geojson: nil }
            assert_status 200
            expect(input.reload.location_description).to be_nil
            expect(input.reload.location_point_geojson).to be_nil
          end
        end

        describe 'profanity blocking on update' do
          before { SettingsService.new.activate_feature! 'blocking_profanity' }

          context 'admin changes only the status of an idea whose stored body contains a blocked word' do
            let(:input) do
              create(
                :idea,
                project: project,
                phases: project.phases,
                idea_status: create(:idea_status),
                body_multiloc: { 'nl-BE' => 'Wat een mietje.' }
              )
            end
            let!(:idea_status_id) { create(:idea_status_proposed).id }

            example_request 'succeeds and persists the new status' do
              assert_status 200
              expect(input.reload.idea_status_id).to eq idea_status_id
            end
          end

          context 'admin edits body_multiloc to add a flagged word in a previously unused locale' do
            let(:input) do
              create(
                :idea,
                project: project,
                phases: project.phases,
                body_multiloc: { 'en' => 'A clean idea.' }
              )
            end
            let(:body_multiloc) { { 'en' => 'A clean idea.', 'nl-BE' => 'Wat een mietje.' } }

            example_request '[error] is blocked with includes_banned_words on body_multiloc' do
              assert_status 422
              json_response = json_parse response_body
              err = json_response.dig(:errors, :base)&.find { |e| e[:error] == 'includes_banned_words' }
              expect(err).to be_present
              expect(err[:blocked_words].pluck(:attribute)).to include('body_multiloc')
            end
          end

          context 'admin edits one locale of body_multiloc; flagged word remains untouched in another locale' do
            let(:input) do
              create(
                :idea,
                project: project,
                phases: project.phases,
                body_multiloc: { 'en' => 'Original.', 'nl-BE' => 'Wat een mietje.' }
              )
            end
            let(:body_multiloc) { { 'en' => 'A cleaner English version.', 'nl-BE' => 'Wat een mietje.' } }

            example_request 'succeeds — unchanged locales are not re-validated' do
              assert_status 200
              expect(input.reload.body_multiloc['en']).to eq 'A cleaner English version.'
            end
          end
        end

        describe 'phase_ids' do
          let(:phase) { project.phases.first }

          context 'when passing some phase ids' do
            let(:phase_ids) { [phase.id] }

            example_request 'Change the idea phases' do
              assert_status 200

              json_response = json_parse response_body
              expect(json_response.dig(:data, :relationships, :phases, :data).pluck(:id)).to match_array phase_ids
            end

            example 'Changes the ideas count of a phase', document: false do
              do_request
              expect(phase.reload.ideas_count).to eq 1
            end
          end

          context 'when passing an empty array of phase ids' do
            let(:phase_ids) { [] }

            example 'Change the idea phases', document: false do
              do_request

              assert_status 200
              json_response = json_parse response_body
              expect(json_response.dig(:data, :relationships, :phases, :data).pluck(:id)).to match_array phase_ids
            end

            example 'Changes the ideas count of a phase when the phases change', document: false do
              do_request
              expect(phase.reload.ideas_count).to eq 0
            end
          end
        end

        describe 'budget' do
          let(:budget) { 1800 }

          example_request 'Change the participatory budget' do
            assert_status 200
            json_response = json_parse response_body
            expect(json_response.dig(:data, :attributes, :budget)).to eq budget
          end
        end

        describe 'Changing an idea to anonymous' do
          let(:allow_anonymous_participation) { true }

          before { project.phases.first.update! allow_anonymous_participation: allow_anonymous_participation }

          example 'Updating values of an anonymously posted idea', document: false do
            input.update! publication_status: 'published', anonymous: true, author: nil
            do_request idea: { location_description: 'HERE' }
            assert_status 200
            expect(response_data.dig(:attributes, :location_description)).to eq 'HERE'
          end

          example 'Changing an idea to anonymous', document: false do
            input.update! publication_status: 'published', anonymous: false, author: admin
            do_request idea: { anonymous: true }
            assert_status 200
            expect(response_data.dig(:attributes, :anonymous)).to be true
            expect(response_data.dig(:attributes, :author_name)).to be_nil
          end

          example 'Updating an anonymously posted idea with an author', document: false do
            input.update! publication_status: 'published', anonymous: true, author: nil
            do_request idea: { author_id: admin.id, publication_status: 'published' }
            assert_status 200
            expect(response_data.dig(:relationships, :author, :data, :id)).to eq admin.id
            expect(response_data.dig(:attributes, :anonymous)).to be false
          end

          describe 'when anonymous posting is not allowed' do
            let(:allow_anonymous_participation) { false }

            example 'Does not reject the anonymous parameter' do
              do_request idea: { anonymous: true }

              assert_status 200
              expect(response_data.dig(:relationships, :author, :data, :id)).to be_nil
              expect(response_data.dig(:attributes, :anonymous)).to be true
            end
          end

          describe 'when anonymous posting is allowed and phase is not current' do
            let(:allow_anonymous_participation) { true }

            example 'updates without error' do
              project.phases.first.update! start_at: 2.weeks.ago, end_at: 1.week.ago

              do_request idea: { body_multiloc: { 'en' => 'Updated body' } }

              assert_status 200
              expect(response_data.dig(:attributes, :body_multiloc)).to eq({ en: 'Updated body' })
            end
          end

          example 'Does not log activities for the author', document: false do
            expect { do_request(idea: { anonymous: true }) }.not_to have_enqueued_job(LogActivityJob).with(anything, anything, admin, anything, anything)
          end

          example 'Does not log activities for the author and clears the author from past activities', document: false do
            clear_activity = create(:activity, item: input, user: admin)
            other_item_activity = create(:activity, item: input, user: create(:user))
            other_user_activity = create(:activity, user: admin)

            expect { do_request(idea: { anonymous: true }) }.not_to have_enqueued_job(LogActivityJob).with(anything, anything, admin, anything, anything)
            expect(clear_activity.reload.user_id).to be_nil
            expect(other_item_activity.reload.user_id).to be_present
            expect(other_user_activity.reload.user_id).to eq admin.id
          end
        end
      end

      context 'when moderator' do
        with_options scope: :idea do
          parameter :idea_status_id, 'The status of the idea, only allowed for admins'
          parameter :assignee_id, 'The user id of the admin that takes ownership. Only allowed for admins.' # Tested in separate engine
        end

        before { header_token_for create(:project_moderator, projects: [project]) }

        let(:idea_status_id) { create(:idea_status).id }

        example_request 'Change the idea status' do
          assert_status 200
          json_response = json_parse response_body
          expect(json_response.dig(:data, :relationships, :idea_status, :data, :id)).to eq idea_status_id
        end
      end
    end

    context 'in a proposals phase' do
      public_input_params(self)
      with_options scope: :idea do
        parameter :custom_field_name1, 'A value for one custom field'
        parameter :cosponsor_ids, 'Array of user ids of the desired cosponsors'
      end

      let(:input) { create(:proposal) }
      let!(:form) { create(:custom_form, :with_default_fields, participation_context: input.creation_phase) }
      let!(:text_field) { create(:custom_field_text, key: 'custom_field_name1', required: true, resource: form) }
      let(:custom_field_name1) { 'changed value' }

      context 'when author' do
        before { header_token_for(author) }

        let(:author) { input.author }
        let(:title_multiloc) { { 'en' => 'Changed title' } }

        example 'Update a proposal' do
          create(:reaction, reactable: input, user: author, mode: 'up')
          do_request
          assert_status 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :attributes, :title_multiloc).stringify_keys).to eq title_multiloc
          expect(json_response.dig(:data, :attributes, :custom_field_name1)).to eq custom_field_name1
        end

        context 'when the proposal has reactions' do
          before { create(:reaction, reactable: input, mode: 'up') }

          example '[error] Update a proposal', document: false do
            do_request
            assert_status 401
          end
        end

        describe do
          let(:input) { create(:proposal, publication_status: 'draft') }
          let(:publication_status) { 'published' }

          example 'Publish a proposal', document: false do
            expect { do_request }.to change { input.reload.publication_status }.from('draft').to('published')
            expect(input.published_at).to be_present
          end
        end

        context 'when reviewing is enabled' do
          let(:creation_phase) { create(:proposals_phase, prescreening_mode: 'all') }
          let(:input) { create(:proposal, idea_status: proposals_status, publication_status: publication_status, creation_phase: creation_phase, project: creation_phase.project) }

          describe do
            let(:proposals_status) { create(:proposals_status, code: 'prescreening') }
            let(:publication_status) { 'submitted' }

            example 'Update a proposal in prescreening', document: false do
              do_request
              assert_status 200
              expect(input.reload.title_multiloc).to eq title_multiloc
            end

            example 'Submit a draft proposal', document: false do
              input.update!(publication_status: 'draft')
              do_request(idea: { publication_status: 'submitted' })

              assert_status 200
              expect(input.reload.publication_status).to eq 'submitted'
              expect(input.submitted_at).to be_present
            end
          end

          describe do
            let(:proposals_status) { create(:proposals_status, code: 'proposed') }
            let(:publication_status) { 'published' }

            example '[error] Cannot update a proposal in proposed', document: false do
              do_request
              assert_status 401
              expect(input.reload.title_multiloc).not_to eq title_multiloc
            end
          end
        end

        describe do
          let(:new_cosponsor) { create(:user) }
          let(:input) { create(:proposal, cosponsors: create_list(:user, 2)) }

          example 'Update the cosponsors' do
            create(:cosponsorship, user: new_cosponsor, idea: input)

            do_request
            assert_status 200
            json_response = json_parse response_body

            expect(json_response.dig(:data, :relationships, :cosponsors, :data).length).to eq 3
            expect(json_response.dig(:data, :relationships, :cosponsors, :data).pluck(:id)).to include new_cosponsor.id
          end
        end

        describe do
          let(:input) { create(:proposal) }
          let(:new_cosponsor) { create(:user) }
          let(:cosponsor_ids) { [new_cosponsor.id] }

          before { CustomField.find_by(code: 'cosponsor_ids').update!(enabled: true) }

          # Adding a cosponsor via an idea update must log a `Cosponsorship 'created'`
          # activity, which is what drives the InvitationToCosponsorIdea notification.
          example 'Adding a cosponsor logs the activity that drives the invite notification', document: false do
            expect { do_request }
              .to have_enqueued_job(LogActivityJob)
              .with(an_instance_of(Cosponsorship), 'created', anything, anything)

            assert_status 200
            expect(input.reload.cosponsors).to include(new_cosponsor)
          end
        end
      end

      context 'when admin' do
        with_options scope: :idea do
          parameter :idea_status_id, 'The status of the idea, only allowed for admins'
          parameter :assignee_id, 'The user id of the admin that takes ownership. Only allowed for admins.' # Tested in separate engine
        end

        before { admin_header_token }

        describe do
          let(:idea_status_id) { create(:proposals_status).id }

          example_request 'Change the idea status' do
            assert_status 200
            json_response = json_parse response_body
            expect(json_response.dig(:data, :relationships, :idea_status, :data, :id)).to eq idea_status_id
          end

          context 'when the proposal has reactions' do
            before { create(:reaction, reactable: input, mode: 'up', user: input.author) }

            let(:input) { create(:proposal, idea_status: create(:proposals_status, code: 'prescreening'), publication_status: 'submitted') }

            example 'Publish the proposal', document: false do
              do_request(idea: { idea_status_id: create(:proposals_status, code: 'proposed').id })
              assert_status 200
            end
          end
        end

        describe do
          let(:input) { create(:proposal, idea_status: create(:proposals_status)) }
          let(:idea_status_id) { create(:proposals_status, code: 'threshold_reached').id }

          example '[error] Manually change the idea status to an automated status', document: false do
            do_request
            expect(input.reload.idea_status.code).not_to eq 'threshold_reached'
          end
        end

        describe do
          let(:phase) { create(:proposals_phase, project: input.project, start_at: 1.year.from_now, end_at: 2.years.from_now) }
          let(:phase_ids) { [phase.id] }

          example '[error] Move a proposal to a different phase', document: false do
            do_request
            assert_status 422
            expect(json_response_body).to include_response_error(:phase_ids, 'cannot_change_phases')
            expect(input.reload.phase_ids).not_to include phase.id
          end
        end

        describe do
          let(:project) { create(:single_phase_proposals_project) }
          let(:project_id) { project.id }

          example '[error] Move a proposal to a different project', document: false do
            do_request
            assert_status 422
            expect(json_response_body).to include_response_error(:project_id, 'cannot_change_project')
            expect(input.reload.project_id).not_to eq project_id
          end
        end

        context 'when the proposal has reactions' do
          before { create(:reaction, reactable: input, mode: 'up') }

          example 'Update a proposal', document: false do
            do_request
            assert_status 200
          end
        end

        context 'when reviewing is enabled' do
          let(:creation_phase) { create(:proposals_phase, prescreening_mode: 'all') }
          let!(:prescreening) { create(:proposals_status, code: 'prescreening') }
          let!(:proposed) { create(:proposals_status, code: 'proposed') }
          let(:input) { create(:proposal, idea_status: proposed, creation_phase: creation_phase, project: creation_phase.project) }
          let(:body_multiloc) { { 'en' => 'Changed body' } }

          example 'Update a proposal in proposed', document: false do
            do_request
            assert_status 200
            expect(input.reload.body_multiloc).to eq body_multiloc
          end

          describe do
            let(:input) { create(:proposal, idea_status: prescreening, publication_status: 'submitted', creation_phase: creation_phase, project: creation_phase.project) }
            let(:idea_status_id) { proposed.id }

            example 'Move a proposal from prescreening to proposed', document: false do
              expect { do_request }.to change { input.reload.publication_status }.from('submitted').to('published')
              expect(input.published_at).to be_present
              expect(input.idea_status.code).to eq 'proposed'
            end
          end
        end
      end
    end

    context 'in a native survey phase' do
      before_all { create(:idea_status_proposed) }

      let(:project) do
        project = create(:single_phase_native_survey_project, phase_attrs: {
          with_permissions: true
        })

        phase = project.phases.first

        permission = phase.permissions.find_by(action: 'posting_idea')
        permission.update!(custom_fields_behavior: 'custom')
        permission.permissions_custom_fields = [
          create(:permissions_custom_field, custom_field: age_field)
        ]

        project
      end

      let(:age_field) { create(:custom_field, key: 'age') }
      let(:author) { create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: age_field, value: 30)]) }
      let(:input) { create(:native_survey_response, project: project, author: author) }

      context 'when author' do
        before { header_token_for(author) }

        describe 'Submitting a final native survey response' do
          before { input.update!(publication_status: 'draft') }

          let(:publication_status) { 'published' }

          example_request 'Can change a survey response from draft to published' do
            assert_status 200
            expect(response_data[:attributes][:publication_status]).to eq 'published'

            # It also saves the custom field values into the idea
            idea = Idea.find(response_data[:id])
            expect(idea.answer_for_key('u_age')&.value).to eq 30
          end

          context 'when the phase is standalone' do
            before { input.creation_phase.update!(placement_type: 'standalone') }

            example_request 'Can change a survey response from draft to published in a standalone phase' do
              assert_status 200
              expect(response_data[:attributes][:publication_status]).to eq 'published'
            end

            context 'with the anonymous parameter' do
              let(:anonymous) { true }

              example_request '[error] Publish an anonymous survey response when the standalone phase does not allow it' do
                assert_status 422
                expect(json_response_body).to include_response_error(:base, 'anonymous_participation_not_allowed')
              end

              context 'when the standalone phase allows anonymous participation' do
                before { input.creation_phase.update!(allow_anonymous_participation: true) }

                example_request 'Publish an anonymous survey response in a standalone phase' do
                  assert_status 200
                  expect(response_data.dig(:attributes, :anonymous)).to be true
                end
              end
            end
          end

          context 'with user_data_collection set to demographics only' do
            before do
              permission = project.phases.first.permissions.find_by(action: 'posting_idea')
              permission.update!(user_data_collection: 'demographics_only')
            end

            let(:publication_status) { 'published' }

            example_request 'Can change a survey response from draft to published' do
              assert_status 200
              expect(response_data[:attributes][:publication_status]).to eq 'published'

              idea = Idea.find(response_data[:id])
              expect(idea.answer_for_key('u_age')&.value).to eq 30
              expect(idea.anonymous).to be true
              expect(idea.author).to be_nil
              expect(idea.author_hash).to eq(Idea.create_author_hash(input.author.id, project.id, true))
            end
          end
        end
      end

      context 'when admin' do
        before { admin_header_token }

        describe 'draft ideas' do
          before { input.update! publication_status: 'draft', idea_import: create(:idea_import, idea: input) }

          let(:publication_status) { 'published' }

          example_request 'Can change an imported native survey response from draft to published' do
            assert_status 200
            expect(response_data[:attributes][:publication_status]).to eq 'published'
          end
        end
      end
    end

    context 'in a voting phase' do
      public_input_params(self)
      with_options scope: :idea do
        parameter :proposed_budget, 'The budget needed to realize the idea, as proposed by the author'
        parameter :budget, 'The budget needed to realize the idea, as determined by the city'
      end

      let(:project) { create(:project_with_past_ideation_and_active_budgeting_phase) }
      let(:input) { create(:idea, project: project, phases: project.phases) }

      context 'when author' do
        before { header_token_for(author) }

        let(:author) { input.author }
        let(:title_multiloc) { { 'en' => 'Changed title' } }

        example '[error] Update an idea', document: false do
          do_request

          assert_status 401
          expect(json_response_body).to include_response_error(:base, 'posting_not_supported')
        end

        describe do
          let(:manual_votes_amount) { 10 }

          example 'Set offline votes' do
            expect { do_request }
              .not_to enqueue_job(LogActivityJob).with(
                input.reload,
                'changed_manual_votes_amount',
                author,
                anything,
                payload: { change: [nil, manual_votes_amount] },
                project_id: input.project_id
              ).exactly(1).times

            expect(input.manual_votes_amount).not_to eq manual_votes_amount
            expect(input.manual_votes_last_updated_by).to be_nil
            expect(input.manual_votes_last_updated_at).to be_nil
          end
        end
      end

      context 'when admin' do
        before { header_token_for(admin) }

        let(:admin) { create(:admin) }

        context 'Moving the idea from a voting phase' do
          before do
            basket = create(:basket, phase: project.phases.last)
            basket.update!(ideas: [input], submitted_at: Time.zone.now)
            basket.baskets_ideas.update_all(votes: 1)
            basket.update_counts!
          end

          context 'Removing the idea from a voting phase' do
            let(:phase_ids) { project.phase_ids.take(1) }

            example 'Successfully removes the idea from a voting phase and recalculates vote counts', document: false do
              # Voting counts before
              expect(input.ideas_phases.pluck(:votes_count)).to contain_exactly(0, 1)

              do_request
              assert_status 200

              # Voting phase counts after
              expect(input.ideas_phases.pluck(:votes_count)).to contain_exactly(0)
            end
          end

          context 'Add an idea back into a voting phase' do
            let(:phase_ids) { [project.phase_ids.last] }

            example 'Successfully added the idea to the voting phase and restores vote counts', document: false do
              # Voting counts before
              input.update!(phases: [project.phases.first])
              expect(input.ideas_phases.pluck(:votes_count)).to contain_exactly(0)

              do_request
              assert_status 200

              expect(input.ideas_phases.pluck(:votes_count)).to contain_exactly(1)
            end
          end

          context 'Moving to a different project' do
            let(:new_project) { create(:single_phase_ideation_project) }
            let(:project_id) { new_project.id }
            let(:phase_ids) { [] }

            example 'Move the idea to another (non-voting) project', document: false do
              do_request
              assert_status 200
            end
          end
        end

        describe do
          let(:manual_votes_amount) { 10 }

          example 'Set offline votes' do
            expect { do_request }
              .to enqueue_job(LogActivityJob).with(
                input.reload,
                'changed_manual_votes_amount',
                admin,
                anything,
                payload: { change: [nil, manual_votes_amount] },
                project_id: input.project_id
              ).exactly(1).times
            assert_status 200

            expect(json_response_body.dig(:data, :attributes, :manual_votes_amount)).to eq manual_votes_amount
            expect(json_response_body.dig(:data, :relationships, :manual_votes_last_updated_by, :data, :id)).to eq admin.id
            expect(json_response_body.dig(:data, :attributes, :manual_votes_last_updated_at)).to be_present
            expect(input.reload.manual_votes_amount).to eq manual_votes_amount
          end
        end
      end
    end

    context 'in a common ground phase' do
      parameter :title_multiloc, 'Multi-locale field with the idea title', extra: 'Maximum 100 characters', scope: :idea

      let(:phase) { create(:common_ground_phase, :ongoing) }
      let(:author) { create(:user) }
      let(:input) { create(:common_ground_input, author: author, phase: phase) }
      let(:title_multiloc) { { 'en' => 'Changed title' } }

      shared_examples 'update_common_ground_input' do
        example 'Update an idea', document: false do
          old_title = input.title_multiloc
          expect(old_title).not_to eq(title_multiloc)

          expect { do_request }
            .to change { input.reload.title_multiloc }
            .from(old_title)
            .to(title_multiloc)

          assert_status 200
        end
      end

      context 'when author' do
        before { header_token_for(author) }

        context 'when the input has reactions' do
          before { create(:reaction, reactable: input, mode: 'up') }

          example '[error] Unauthorized', document: false do
            do_request
            assert_status 401
            expect(json_response_body).to include_response_error(:base, 'votes_exist')
          end
        end

        context 'when the input has no reactions' do
          include_examples 'update_common_ground_input'
        end

        context 'when the input has only self-reactions' do
          before { create(:reaction, reactable: input, user: author, mode: 'up') }

          include_examples 'update_common_ground_input'
        end
      end

      context 'when admin' do
        let(:admin) { create(:admin) }

        before { header_token_for(admin) }

        context 'when the input has reactions' do
          before { create(:reaction, reactable: input, mode: 'up') }

          include_examples 'update_common_ground_input'
        end
      end
    end
  end
end
