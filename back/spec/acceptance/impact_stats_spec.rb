# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

# The platform cache key is the same in every example, so each one starts from an empty
# cache.
resource 'Impact stats', :clear_cache do
  explanation <<~DESC
    Counts for the Impact stats widget and the variables in HTML blocks, shown to any
    visitor. They count only projects any visitor can see. Only available with the impact_stats feature on, which it is by
    default.

    The figures are usually at most five minutes old. While another request is
    recalculating them, the previous figures come back with refreshing set to true, and
    asking again a few seconds later usually gets the new ones. A recalculation that fails
    or runs long keeps the previous figures for longer, so a client should stop asking
    after a few tries. calculated_at is when the figures were calculated.
  DESC

  before { set_api_content_type }

  get 'web_api/v1/impact_stats' do
    parameter :scope_type, 'What to count: "platform", "project", "folder" or "space".', required: true
    parameter :scope_id, 'The id of the project, folder or space. Not found (404) for a project or folder a visitor may not see, whoever asks. Any space is found while the spaces feature is on.'
    parameter :include_unlisted, 'With "true", also count projects that open by link but are in no public list. A project asked for by id always counts.'

    let(:scope_type) { 'platform' }
    let!(:project) { create(:project) }

    def preview_link_on
      settings = AppConfiguration.instance.settings
      settings['project_preview_link'] = { 'enabled' => true, 'allowed' => true }
      AppConfiguration.instance.update!(settings: settings)
    end

    before do
      create(:idea, project: project)
      create(:idea, project: create(:project, listed: false))
    end

    example_request 'Get the Impact stats figures of the platform' do
      assert_status 200
      expect(response_data[:type]).to eq 'impact_stats'
      expect(response_data[:attributes].keys).to match_array(ImpactStatsService::FIGURES + %i[calculated_at refreshing])
      expect(response_data[:attributes][:ideas]).to eq 1
    end

    example 'Say when the figures were calculated, and that they are not being refreshed', document: false do
      freeze_time do
        do_request

        expect(response_data[:attributes][:calculated_at]).to eq Time.current.iso8601(3)
        expect(response_data[:attributes][:refreshing]).to be false
      end
    end

    example 'Get the figures including link-only projects' do
      do_request(include_unlisted: 'true')

      assert_status 200
      expect(response_data[:attributes][:ideas]).to eq 2
    end

    example 'Count the listed projects when include_unlisted is "false"', document: false do
      do_request(include_unlisted: 'false')

      expect(response_data[:attributes][:ideas]).to eq 1
    end

    example 'Keep the two totals apart in the cache', document: false do
      do_request
      do_request(include_unlisted: 'true')

      expect(response_data[:attributes][:ideas]).to eq 2
    end

    example 'Ignore a preview link, as every visitor gets the same answer', document: false do
      preview_link_on
      draft = create(:project, :draft)
      create(:idea, project: draft)
      header('Cookie', "preview_token=#{draft.preview_token}")

      do_request

      assert_status 200
      expect(response_data[:attributes][:ideas]).to eq 1
    end

    example 'Give an admin the figures a visitor gets', document: false do
      create(:idea, project: create(:project, :draft))
      header_token_for(create(:admin))

      do_request

      assert_status 200
      expect(response_data[:attributes][:ideas]).to eq 1
    end

    describe 'one project, folder or space' do
      let(:draft) { create(:project, :draft) }

      # A listed project outside the folder or space, so its figures differ from the
      # platform's.
      before do
        create(:idea, project: draft)
        create(:idea, project: create(:project))
      end

      example 'Get the Impact stats figures of a project' do
        do_request(scope_type: 'project', scope_id: project.id)

        assert_status 200
        expect(response_data[:attributes][:ideas]).to eq 1
      end

      example 'Get the Impact stats figures of a folder' do
        folder = create(:project_folder, projects: [project])

        do_request(scope_type: 'folder', scope_id: folder.id)

        assert_status 200
        expect(response_data[:attributes][:ideas]).to eq 1
      end

      example 'Get the Impact stats figures of a space' do
        SettingsService.new.activate_feature!('spaces')
        space = create(:space)
        project.update!(space: space)

        do_request(scope_type: 'space', scope_id: space.id)

        assert_status 200
        expect(response_data[:attributes][:ideas]).to eq 1
      end

      example '[error] Get the figures of a project a visitor may not see' do
        do_request(scope_type: 'project', scope_id: draft.id)

        assert_status 404
      end

      example '[error] Give a hidden project and an unknown one the same answer', document: false do
        do_request(scope_type: 'project', scope_id: draft.id)
        hidden = [status, response_body]
        do_request(scope_type: 'project', scope_id: SecureRandom.uuid)

        assert_status 404
        expect([status, response_body]).to eq hidden
      end

      example '[error] Get the figures of a draft project with its preview link', document: false do
        preview_link_on
        header('Cookie', "preview_token=#{draft.preview_token}")

        do_request(scope_type: 'project', scope_id: draft.id)

        assert_status 404
      end

      example '[error] Get the figures of a draft project as an admin', document: false do
        header_token_for(create(:admin))

        do_request(scope_type: 'project', scope_id: draft.id)

        assert_status 404
      end
    end

    example '[error] Get the figures of an unknown scope', document: false do
      do_request(scope_type: 'galaxy')

      assert_status 422
      expect(json_response_body.dig(:errors, :scope_type, 0, :error)).to eq 'inclusion'
    end

    example '[error] Get the figures with no scope', document: false do
      do_request(scope_type: nil)

      assert_status 422
      expect(json_response_body.dig(:errors, :scope_type, 0, :error)).to eq 'inclusion'
    end

    example 'Get the figures whatever the features that show them', document: false do
      SettingsService.new.deactivate_feature!('themed_widgets')
      SettingsService.new.deactivate_feature!('html_block_in_content_builder')

      do_request

      assert_status 200
    end

    example '[error] Get the figures with impact stats off', document: false do
      SettingsService.new.deactivate_feature!('impact_stats')

      do_request

      assert_status 401
      expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'impact_stats_disabled'
    end
  end
end
