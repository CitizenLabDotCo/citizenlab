# frozen_string_literal: true

require 'rails_helper'

describe SideFxIdeaService do
  let(:service) { described_class.new }
  let(:user) { create(:user) }
  let(:phase) { create(:phase) }

  describe 'after_create' do
    it "logs a 'created' action activity job" do
      idea = create(:idea, author: user)

      expect { service.after_create(idea, user, phase) }
        .to enqueue_job(LogActivityJob)
        .with(
          idea,
          'created',
          user,
          idea.updated_at.to_i,
          project_id: idea.project_id,
          payload: { idea: service.send(:serialize_idea, idea) }
        )
        .exactly(1).times
    end

    it "logs a 'submitted' action job when the publication_status is submitted" do
      idea = create(:idea, publication_status: 'submitted', author: user)

      expect { service.after_create(idea, user, phase) }
        .to enqueue_job(LogActivityJob)
        .with(idea, 'submitted', user, idea.submitted_at.to_i, project_id: idea.project_id)
        .exactly(1).times
    end

    it "logs a 'submitted' action job when the publication_status is published" do
      idea = create(:idea, publication_status: 'published', author: user)

      expect { service.after_create(idea, user, phase) }
        .to enqueue_job(LogActivityJob)
        .with(idea, 'submitted', user, idea.submitted_at.to_i, project_id: idea.project_id)
        .exactly(1).times
    end

    it "logs a 'published' action job when the publication_status is published" do
      idea = create(:idea, publication_status: 'published', author: user)

      expect { service.after_create(idea, user, phase) }
        .to enqueue_job(LogActivityJob)
        .with(idea, 'published', user, idea.published_at.to_i, project_id: idea.project_id)
        .exactly(1).times
        .and enqueue_job(Seo::ScrapeFacebookJob).exactly(1).times
    end

    it "doesn't log a 'submitted' action job when the publication_status is draft" do
      idea = create(:idea, publication_status: 'draft')
      expect { service.after_create(idea, user, phase) }
        .not_to enqueue_job(LogActivityJob)
        .with(idea, 'submitted', any_args)
    end

    it "doesn't log a 'published' action job when the publication_status is draft" do
      idea = create(:idea, publication_status: 'draft')
      expect { service.after_create(idea, user, phase) }
        .not_to enqueue_job(LogActivityJob)
        .with(idea, 'published', any_args)
    end

    context 'followers' do
      let!(:project) { create(:project) }
      let!(:folder) { create(:project_folder, projects: [project]) }
      let!(:idea) { create(:idea, project: project) }
      let!(:phase) { create(:phase, project: project) }

      it 'creates idea, project and folder followers' do
        expect do
          service.after_create(idea.reload, user, phase)
        end.to change(Follower, :count).from(0).to(3)

        expect(user.follows.pluck(:followable_id)).to contain_exactly idea.id, project.id, folder.id
      end

      it 'does not create followers if the project is hidden' do
        project.update!(hidden: true)
        expect do
          service.after_create(idea.reload, user, phase)
        end.not_to change(Follower, :count)
      end

      it 'creates only creates project and folder followers for native_survey responses' do
        project = create(:project)
        folder = create(:project_folder, projects: [project])
        idea = create(
          :idea,
          creation_phase: create(:native_survey_phase, with_permissions: true, project:),
          project:
        )
        expect do
          service.after_create(idea.reload, user, idea.creation_phase)
        end.to change(Follower, :count).from(0).to(2)

        expect(user.follows.pluck(:followable_id)).to contain_exactly project.id, folder.id
      end
    end

    it 'creates a cosponsorship' do
      cosponsor = create(:user)
      idea = create(:idea, cosponsor_ids: [cosponsor.id])

      expect { service.after_create(idea.reload, user, phase) }
        .to enqueue_job(LogActivityJob)
        .with(
          idea.cosponsorships.first,
          'created',
          user,
          idea.cosponsorships.first.created_at.to_i
        )
        .exactly(1).times
    end

    it 'sets the manual_votes_count of its phases' do
      project = create(:project)
      phase1, phase2 = create_list(:phase_sequence, 2, project: project)
      create(:idea, manual_votes_amount: 2, project: project, phases: [phase1])
      phase1.update_manual_votes_count!
      idea = create(:idea, manual_votes_amount: 3, project: project, phases: [phase1, phase2])
      service.after_create(idea, user, phase1)

      expect(phase1.reload.manual_votes_count).to eq 5
      expect(phase2.reload.manual_votes_count).to eq 3
    end

    it 'enqueues an upsert embedding job when the input_iq feature is turned on' do
      SettingsService.new.activate_feature! 'input_iq'
      idea = create(:idea, author: user)
      expect { service.after_create(idea, user, phase) }
        .to enqueue_job(UpsertEmbeddingJob)
        .with(idea)
        .exactly(1).times
    end

    it "doesn't enqueue an upsert embedding job when the input_iq feature is turned off" do
      SettingsService.new.deactivate_feature! 'input_iq'
      idea = create(:idea, author: user)
      expect { service.after_create(idea, user, phase) }
        .not_to enqueue_job(UpsertEmbeddingJob)
        .with(idea)
    end

    it "doesn't enqueue an upsert embedding job for survey responses" do
      SettingsService.new.activate_feature! 'input_iq'
      create(:idea_status_proposed)
      phase = create(:native_survey_phase, with_permissions: true)

      idea = create(
        :native_survey_response,
        author: user,
        creation_phase: phase,
        project: phase.project
      )

      expect { service.after_create(idea, user, phase) }
        .not_to enqueue_job(UpsertEmbeddingJob)
        .with(idea)
    end

    it 'enqueues a wise voice detection job if feed is in available_views' do
      idea = create(:idea)
      idea.phases.first.update!(presentation_mode: 'feed', available_views: %w[card feed])
      expect { service.after_create(idea, user, phase) }
        .to enqueue_job(WiseVoiceDetectionJob)
        .with(idea)
        .exactly(1).times
    end

    it "doesn't enqueue a wise voice detection job if feed is not in available_views" do
      idea = create(:idea)
      expect { service.after_create(idea, user, phase) }
        .not_to enqueue_job(WiseVoiceDetectionJob)
    end

    it 'enqueues an IdeaFeed::BatchTopicClassificationJob if live_input_topics_enabled is true' do
      idea = create(:idea)
      idea.project.update!(live_auto_input_topics_enabled: true)
      expect { service.after_create(idea, user, phase) }
        .to enqueue_job(IdeaFeed::BatchTopicClassificationJob)
        .with(idea.project, [idea.id])
        .exactly(1).times
    end

    it "doesn't enqueue an IdeaFeed::BatchTopicClassificationJob if the presentation_mode is not feed" do
      idea = create(:idea)
      expect { service.after_create(idea, user, phase) }
        .not_to enqueue_job(IdeaFeed::BatchTopicClassificationJob)
    end

    it "doesn't enqueue an IdeaFeed::BatchTopicClassificationJob if topics are already assigned" do
      idea = create(:idea)
      idea.project.update!(live_auto_input_topics_enabled: true)
      topic = create(:input_topic, project: idea.project)
      idea.update!(input_topics: [topic])
      expect { service.after_create(idea, user, phase) }
        .not_to enqueue_job(IdeaFeed::BatchTopicClassificationJob)
    end
  end

  describe 'after_update' do
    it "logs a 'submitted' action job when the publication_status goes from draft to submitted" do
      idea = create(:idea, publication_status: 'draft', author: user)
      idea.update!(publication_status: 'submitted')

      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob)
        .with(idea, 'submitted', user, idea.submitted_at.to_i, project_id: idea.project_id)
        .exactly(1).times
    end

    it "logs a 'submitted' action job when the publication_status goes from draft to published" do
      idea = create(:idea, publication_status: 'draft', author: user)
      idea.update!(publication_status: 'published')

      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob)
        .with(idea, 'submitted', user, idea.submitted_at.to_i, project_id: idea.project_id)
        .exactly(1).times
    end

    it "doesn't log a 'submitted' action job when the publication_status goes from submitted to published" do
      idea = create(:idea, publication_status: 'submitted', author: user)
      idea.update!(publication_status: 'published')
      expect { service.after_update(idea, user) }
        .not_to enqueue_job(LogActivityJob)
        .with(idea, 'submitted', any_args)
    end

    it "logs a 'published' action job when the publication_status goes from draft to published" do
      idea = create(:idea, publication_status: 'draft', author: user)
      idea.update!(publication_status: 'published')

      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob)
        .with(idea, 'published', user, idea.published_at.to_i, project_id: idea.project_id)
        .exactly(1).times
    end

    it "logs a 'published' action job when the publication_status goes from submitted to published" do
      idea = create(:idea, publication_status: 'submitted', author: user)
      idea.update!(publication_status: 'published')

      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob)
        .with(idea, 'published', user, idea.published_at.to_i, project_id: idea.project_id)
        .exactly(1).times
    end

    it "logs a 'changed' action job when the idea has changed" do
      idea = create(:idea)
      old_title_multiloc = idea.title_multiloc

      idea.update!(title_multiloc: { en: 'something else' })
      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob).with(
          idea,
          'changed',
          user,
          idea.updated_at.to_i,
          payload: {
            change: { title_multiloc: [old_title_multiloc, { en: 'something else' }] },
            idea: service.send(:serialize_idea, idea)
          },
          project_id: idea.project_id
        ).exactly(1).times
        .and enqueue_job(Seo::ScrapeFacebookJob).exactly(1).times
    end

    it "logs changes to location_point in 'changed' action payload" do
      idea = create(:idea)
      old_location_point = idea.location_point_geojson

      idea.update!(location_point_geojson: { 'type' => 'Point', 'coordinates' => [42.42, 42.42] })

      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob).with(
          idea,
          'changed',
          user,
          idea.updated_at.to_i,
          payload: {
            change: { location_point: [old_location_point, { type: 'Point', coordinates: [42.42, 42.42] }] },
            idea: service.send(:serialize_idea, idea)
          },
          project_id: idea.project_id
        ).exactly(1).times
        .and enqueue_job(Seo::ScrapeFacebookJob).exactly(1).times
    end

    it "logs a 'changed_title' action job when the title has changed" do
      idea = create(:idea)
      old_idea_title = idea.title_multiloc
      idea.update!(title_multiloc: { en: 'changed' })

      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob).with(
          idea,
          'changed_title',
          any_args,
          payload: { change: [old_idea_title, idea.title_multiloc] },
          project_id: idea.project_id
        ).exactly(1).times
    end

    it "logs a 'changed_body' action job when the body has changed" do
      idea = create(:idea)
      old_idea_body = idea.body_multiloc
      idea.update!(body_multiloc: { en: 'changed' })

      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob).with(
          idea,
          'changed_body',
          any_args,
          payload: { change: [old_idea_body, idea.body_multiloc] },
          project_id: idea.project_id
        )
    end

    it "logs a 'changed_status' action job when the idea_status has changed" do
      idea = create(:idea)
      old_idea_status = idea.idea_status
      new_idea_status = create(:idea_status)
      idea.update!(idea_status: new_idea_status)

      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob).with(
          idea,
          'changed_status',
          user,
          idea.updated_at.to_i,
          payload: { change: [old_idea_status.id, new_idea_status.id] },
          project_id: idea.project_id
        ).exactly(1).times
    end

    it 'creates a cosponsorship when cosponsor_ids change' do
      cosponsor = create(:user)

      idea = create(:idea)
      idea.update!(cosponsor_ids: [cosponsor.id])

      expect { service.after_update(idea, user) }
        .to enqueue_job(LogActivityJob)
        .with(
          idea.cosponsorships.first,
          'created',
          user,
          idea.cosponsorships.first.created_at.to_i
        ).exactly(1).times
    end

    it 'sets the manual_votes_count after changing the manual votes amount' do
      phase = create(:phase)
      idea = create(:idea, manual_votes_amount: 2, project: phase.project, phases: [phase])
      phase.update_manual_votes_count!
      idea.update!(manual_votes_amount: 7)
      service.after_update(idea, user)

      expect(phase.reload.manual_votes_count).to eq 7
    end

    it 'sets the manual_votes_count after clearing the manual votes amount' do
      phase = create(:phase)
      idea = create(:idea, manual_votes_amount: 2, project: phase.project, phases: [phase])
      phase.update_manual_votes_count!
      idea.update!(manual_votes_amount: nil)
      service.after_update(idea, user)

      expect(phase.reload.manual_votes_count).to eq 0
    end

    it 'sets the manual_votes_count after adding a phase' do
      phase = create(:phase)
      create(:idea, manual_votes_amount: 2, project: phase.project, phases: [phase])
      idea = create(:idea, manual_votes_amount: 1, project: phase.project, phases: [])
      phase.update_manual_votes_count!
      service.before_update(idea, user)
      idea.update!(phase_ids: [phase.id])
      service.after_update(idea, user)

      expect(phase.reload.manual_votes_count).to eq 3
    end

    it 'sets the manual_votes_count after removing a phase' do
      phase = create(:phase)
      create(:idea, manual_votes_amount: 2, project: phase.project, phases: [phase])
      idea = create(:idea, manual_votes_amount: 1, project: phase.project, phases: [phase])
      phase.update_manual_votes_count!
      service.before_update(idea, user)
      idea.update!(phase_ids: [])
      service.after_update(idea, user)

      expect(phase.reload.manual_votes_count).to eq 2
    end

    it 'enqueues an upsert embedding job when the input_iq feature is turned on and the title changed' do
      SettingsService.new.activate_feature! 'input_iq'
      idea = create(:idea, author: user)
      idea.update!(title_multiloc: { en: 'changed' })
      expect { service.after_update(idea, user) }
        .to enqueue_job(UpsertEmbeddingJob)
        .with(idea)
        .exactly(1).times
    end

    it 'enqueues an upsert embedding job when the input_iq feature is turned on and the body changed' do
      SettingsService.new.activate_feature! 'input_iq'
      idea = create(:idea, author: user)
      idea.update!(body_multiloc: { en: 'changed' })
      expect { service.after_update(idea, user) }
        .to enqueue_job(UpsertEmbeddingJob)
        .with(idea)
        .exactly(1).times
    end

    it "doesn't enqueue an upsert embedding job when the input_iq feature is turned on but title and body didn't change" do
      SettingsService.new.activate_feature! 'input_iq'
      idea = create(:idea, author: user)
      expect { service.after_update(idea, user) }
        .not_to enqueue_job(UpsertEmbeddingJob)
        .with(idea)
    end

    it "doesn't enqueue an upsert embedding job when the input_iq feature is turned off" do
      SettingsService.new.deactivate_feature! 'input_iq'
      idea = create(:idea, author: user)
      idea.update!(title_multiloc: { en: 'changed' })
      expect { service.after_update(idea, user) }
        .not_to enqueue_job(UpsertEmbeddingJob)
        .with(idea)
    end

    it "doesn't enqueue an upsert embedding job for survey responses" do
      SettingsService.new.activate_feature! 'input_iq'
      create(:idea_status_proposed)
      phase = create(:native_survey_phase, with_permissions: true)

      idea = create(
        :native_survey_response,
        author: user,
        creation_phase: phase,
        project: phase.project
      )

      expect { service.after_update(idea, user) }
        .not_to enqueue_job(UpsertEmbeddingJob)
        .with(idea)
    end

    it 'enqueues a wise voice detection job when feed is in available_views and title or body changed' do
      idea = create(:idea)
      idea.phases.first.update!(presentation_mode: 'feed', available_views: %w[card feed])
      idea.update!(title_multiloc: { en: 'changed' })
      expect { service.after_update(idea, user) }
        .to enqueue_job(WiseVoiceDetectionJob)
        .with(idea)
        .exactly(1).times
    end

    it 'does not enqueue a wise voice detection job when feed is not in available_views' do
      idea = create(:idea)
      idea.update!(title_multiloc: { en: 'changed' })
      expect { service.after_update(idea, user) }
        .not_to enqueue_job(WiseVoiceDetectionJob)
        .with(idea)
    end

    it 'does not enqueue a wise voice detection job when live_auto_input_topics_enabled is true but title and body did not change' do
      idea = create(:idea).reload
      idea.project.update!(live_auto_input_topics_enabled: true)
      expect { service.after_update(idea, user) }
        .not_to enqueue_job(WiseVoiceDetectionJob)
        .with(idea)
    end

    it 'enqueues an IdeaFeed::BatchTopicClassificationJob when live_auto_input_topics_enabled is true and title or body changed' do
      idea = create(:idea)
      idea.project.update!(live_auto_input_topics_enabled: true)
      idea.update!(title_multiloc: { en: 'changed' })
      expect { service.after_update(idea, user) }
        .to enqueue_job(IdeaFeed::BatchTopicClassificationJob)
        .with(idea.project, [idea.id])
        .exactly(1).times
    end

    it 'does not enqueue an IdeaFeed::BatchTopicClassificationJob when presentation_mode is not feed' do
      idea = create(:idea)
      idea.update!(title_multiloc: { en: 'changed' })
      expect { service.after_update(idea, user) }
        .not_to enqueue_job(IdeaFeed::BatchTopicClassificationJob)
    end

    context 'user fields in survey form' do
      let(:phase) { create(:native_survey_phase, with_permissions: true) }
      let(:gender_field) { create(:custom_field_gender) }
      let(:idea) do
        create(
          :native_survey_response,
          creation_phase: phase,
          project: phase.project,
          publication_status: 'draft',
          author: user,
          custom_field_answers: [
            build(:custom_field_answer, value: 'test'),
            build(:custom_field_answer, key: 'u_gender', custom_field: gender_field, value: 'female')
          ]
        )
      end

      before do
        create(:idea_status_proposed)
        gender_field
      end

      it "updates the user profile from the survey input fields when 'user_fields_in_form' is turned on" do
        phase.permissions.find_by(action: 'posting_idea').update!(user_fields_in_form: true)
        idea.update!(publication_status: 'published')
        service.after_update(idea, user)
        expect(user.custom_field_answers.pluck(:key, :value)).to eq [%w[gender female]]
      end

      it "does not update the user profile when 'user_fields_in_form' is turned off" do
        idea.update!(publication_status: 'published')
        service.after_update(idea, user)
        expect(user.custom_field_answers).to be_empty
      end

      it "updates the user profile from the survey data when permitted_by = 'everyone' and there are permissions_custom_fields" do
        # Even though user_fields_in_form = false, we update the user
        # because when permitted_by = 'everyone' and there are permissions_custom_fields,
        # the fields always shown in the form
        permission = Permission.find_by(
          permission_scope_id: phase.id,
          action: 'posting_idea'
        )

        permission.user_fields_in_form = false
        permission.permitted_by = 'everyone'
        permission.permissions_custom_fields = [create(:permissions_custom_field)]
        permission.save!

        idea.update!(publication_status: 'published')
        service.after_update(idea, user)
        expect(user.custom_field_answers.pluck(:key, :value)).to eq [%w[gender female]]
      end

      it 'updates user profile from the survey data when permitted_by = users and there are permissions_custom_fields' do
        permission = Permission.find_by(
          permission_scope_id: phase.id,
          action: 'posting_idea'
        )

        permission.user_fields_in_form = true
        permission.permitted_by = 'users'
        permission.permissions_custom_fields = [create(:permissions_custom_field)]
        permission.save!

        idea.update!(publication_status: 'published')
        service.after_update(idea, user)
        expect(user.custom_field_answers.pluck(:key, :value)).to eq [%w[gender female]]
      end

      it 'does not update user profile if user_fields_in_form = false' do
        permission = Permission.find_by(
          permission_scope_id: phase.id,
          action: 'posting_idea'
        )

        permission.user_fields_in_form = false
        permission.permitted_by = 'users'
        permission.permissions_custom_fields = [create(:permissions_custom_field)]
        permission.save!

        idea.update!(publication_status: 'published')
        service.after_update(idea, user)
        expect(user.custom_field_answers).to be_empty
      end
    end

    # context 'native survey responses' do
    #   before { create(:idea_status_proposed) }
    #
    #   let(:idea) { create(:native_survey_response, publication_status: 'draft') }
    #
    #   it 'deletes other draft responses by the same user when the survey response is submitted (published)' do
    #     create(:native_survey_response, publication_status: 'draft', project: idea.project, creation_phase: idea.creation_phase, author: idea.author)
    #     idea.update!(publication_status: 'published')
    #     expect { service.after_update(idea, user) }
    #       .to change { Idea.all.count }.from(2).to(1)
    #   end
    #
    #   it 'does not deletes draft responses by different users when the survey response is submitted (published)' do
    #     create(:native_survey_response, publication_status: 'draft', project: idea.project, creation_phase: idea.creation_phase)
    #     idea.update!(publication_status: 'published')
    #     service.after_update(idea, user)
    #     expect(Idea.all.count).to eq 2
    #   end
    #
    #   it 'does not deletes draft responses when the survey response is still in draft' do
    #     create(:native_survey_response, publication_status: 'draft', project: idea.project, creation_phase: idea.creation_phase)
    #     idea.update!(custom_field_values: {})
    #     service.after_update(idea, user)
    #     expect(Idea.all.count).to eq 2
    #   end
    # end
  end

  describe 'after_copy' do
    it 'logs the filters and the destination phase, but no records' do
      source_phase = create(:phase)
      job = Ideas::CopyJob.new(:submitted_or_published, { phase: source_phase.id }, phase, user, allow_duplicates: true)
      allow(job).to receive(:tracker).and_return(create(:jobs_tracker))

      expect { service.after_copy(job, user) }
        .to enqueue_job(LogActivityJob)
        .with(
          job.tracker,
          'enqueued_idea_copy_job',
          user,
          job.tracker.created_at.to_i,
          hash_including(payload: { filters: { phase: source_phase.id }, dest_phase_id: phase.id })
        )
    end
  end

  describe 'after_destroy' do
    it "logs a 'deleted' action job when the idea is destroyed" do
      idea = create(:idea)
      freeze_time do
        frozen_idea = idea.destroy
        expect { service.after_destroy(frozen_idea, user) }
          .to enqueue_job(LogActivityJob).exactly(1).times
      end
    end

    it 'sets the manual_votes_count of its phases' do
      phase = create(:phase)
      create(:idea, manual_votes_amount: 2, project: phase.project, phases: [phase])
      idea = create(:idea, manual_votes_amount: 3, project: phase.project, phases: [phase])
      phase.update_manual_votes_count!
      idea.destroy!
      service.after_destroy(idea, user)

      expect(phase.reload.manual_votes_count).to eq 2
    end
  end
end
