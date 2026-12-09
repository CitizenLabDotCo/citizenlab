# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Deleted ideas' do
  explanation <<~EXPLANATION
    Ideas and proposals that managers delete wait in the bin for 30 days, with
    their comments, reactions and followers, where the project's moderators can
    restore them or delete them for good. Until then they are gone from every
    public list, page, map and count. Residents deleting their own idea, and
    anyone deleting an input in a voting phase, delete it at once.
  EXPLANATION

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    create(:idea_status_proposed)
    # The bin comes with the redesigned Manage view.
    SettingsService.new.activate_feature!('project_backoffice_redesign')
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:user) { create(:project_moderator, projects: [project]) }
  let!(:idea) { create(:idea, project: project) }
  let!(:kept) { create(:idea, project: project) }
  let!(:comment) { create(:comment, idea: idea) }
  let(:scope_params) { { projects: [project.id], phase: phase.id, transitive: true } }

  delete 'web_api/v1/ideas/:id' do
    let(:id) { idea.id }

    example_request 'Delete an idea, which goes to the bin' do
      assert_status 200
      expect(Idea.deleted.find(id).deleted_by).to eq user
      expect(Comment.exists?(comment.id)).to be true
      expect(phase.reload.ideas_count).to eq 1
    end

    context 'for its author' do
      let(:user) { idea.author }

      example_request 'Delete one\'s own idea at once', document: false do
        assert_status 200
        expect(Idea.with_deleted.exists?(id)).to be false
      end
    end

    context 'without the redesigned Manage view, which shows the bin' do
      before { SettingsService.new.deactivate_feature!('project_backoffice_redesign') }

      example_request 'Delete an idea at once', document: false do
        assert_status 200
        expect(Idea.with_deleted.exists?(id)).to be false
        expect(Comment.exists?(comment.id)).to be false
      end
    end

    context 'on a proposal' do
      let(:proposal) { create(:proposal) }
      let(:id) { proposal.id }
      let(:user) { create(:project_moderator, projects: [proposal.project]) }

      example_request 'Delete a proposal, which goes to the bin', document: false do
        assert_status 200
        expect(Idea.deleted.exists?(id)).to be true
      end
    end
  end

  context 'with an idea in the bin' do
    before { idea.move_to_bin!(user) }

    get 'web_api/v1/ideas' do
      example 'List the deleted ideas of a phase' do
        do_request(**scope_params, deleted: true)

        assert_status 200
        expect(response_data.pluck(:id)).to eq [idea.id]
        expect(response_data.first.dig(:attributes, :restorable_until)).to be_present
      end

      context 'for a resident' do
        let(:user) { create(:user) }

        example 'Leave the deleted idea out of the public list', document: false do
          do_request(projects: [project.id])

          expect(response_data.pluck(:id)).to eq [kept.id]
        end
      end
    end

    get 'web_api/v1/ideas/filter_counts' do
      let(:user) { create(:user) }

      example 'Leave the deleted idea out of the filter counts', document: false do
        do_request(projects: [project.id])

        expect(json_response_body.dig(:data, :attributes, :total)).to eq 1
      end
    end

    get 'web_api/v1/ideas/as_markers' do
      let(:user) { create(:user) }

      example 'Leave the deleted idea off the map', document: false do
        do_request(projects: [project.id])

        expect(response_data.pluck(:id)).to eq [kept.id]
      end
    end

    get 'web_api/v1/ideas/by_slug/:slug' do
      let(:slug) { idea.slug }
      let(:user) { create(:user) }

      example_request '[error] Get a deleted idea by its slug', document: false do
        assert_status 404
      end
    end

    get 'web_api/v1/ideas/:idea_id/comments' do
      let(:idea_id) { idea.id }
      let(:user) { create(:user) }

      example_request '[error] List the comments of a deleted idea', document: false do
        assert_status 200
        expect(response_data).to be_empty
      end
    end

    get 'web_api/v1/comments/:id' do
      let(:id) { comment.id }
      let(:user) { create(:user) }

      example_request '[error] Get a comment of a deleted idea', document: false do
        assert_status 401
      end
    end

    post 'web_api/v1/ideas/:id/restore' do
      let(:id) { idea.id }

      example_request 'Restore a deleted idea with its comments' do
        assert_status 200
        restored = Idea.find(id)
        expect(restored.comments).to eq [comment]
        expect(phase.reload.ideas_count).to eq 2
        expect(project.reload.comments_count).to eq 1
      end
    end

    delete 'web_api/v1/ideas/:id/destroy_permanently' do
      let(:id) { idea.id }

      example_request 'Delete a deleted idea for good, with its comments' do
        assert_status 200
        expect(Idea.with_deleted.exists?(id)).to be false
        expect(Comment.exists?(comment.id)).to be false
        expect(project.reload.comments_count).to eq 0
      end
    end
  end
end
