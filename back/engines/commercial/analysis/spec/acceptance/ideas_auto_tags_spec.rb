# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Ideas' do
  before { header 'Content-Type', 'application/json' }

  let(:project) { create(:single_phase_ideation_project) }
  let(:tag) { create(:tag) }
  let(:other_tag) { create(:tag) }
  let!(:idea1) { create(:idea, project:) }
  let!(:idea2) { create(:idea, project:) }
  let!(:idea3) { create(:idea, project:) }
  let(:projects) { [project.id] }

  before do
    create(:tagging, tag:, input: idea1)
    create(:tagging, tag:, input: idea2)
    create(:tagging, tag: other_tag, input: idea2)
  end

  get 'web_api/v1/ideas' do
    parameter :projects, 'Filter by projects (OR)', required: false
    parameter :auto_tags, 'Filter to inputs in moderatable projects with one of these analysis tags (OR)', required: false

    example 'List the inputs with an auto tag', document: false do
      header_token_for create(:project_moderator, projects: [project])

      do_request(auto_tags: [other_tag.id])

      assert_status 200
      expect(response_data.pluck(:id)).to eq [idea2.id]
    end

    example 'List no inputs by auto tag for a resident', document: false do
      header_token_for create(:user)

      do_request(auto_tags: [tag.id])

      assert_status 200
      expect(response_data).to eq []
    end
  end

  get 'web_api/v1/ideas/filter_counts' do
    parameter :projects, 'Filter by projects (OR)', required: false
    parameter :auto_tags, 'Filter to inputs in moderatable projects with one of these analysis tags (OR)', required: false

    example 'Count inputs per auto tag for a moderator, ignoring the auto tag filter', document: false do
      header_token_for create(:project_moderator, projects: [project])

      do_request(auto_tags: [other_tag.id])

      assert_status 200
      attributes = json_response_body.dig(:data, :attributes)
      expect(attributes[:auto_tag_id]).to eq({ tag.id.to_sym => 2, other_tag.id.to_sym => 1 })
      expect(attributes[:total]).to eq 1
    end

    example 'Leave out the auto tag counts for a resident', document: false do
      header_token_for create(:user)

      do_request

      assert_status 200
      expect(json_response_body.dig(:data, :attributes)).not_to have_key(:auto_tag_id)
    end

    example 'Leave out the auto tag counts for a moderator of another project', document: false do
      header_token_for create(:project_moderator)

      do_request

      assert_status 200
      expect(json_response_body.dig(:data, :attributes)).not_to have_key(:auto_tag_id)
    end
  end
end
