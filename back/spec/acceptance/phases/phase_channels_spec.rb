# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Phase channels' do
  explanation 'The channels a phase takes inputs from besides the platform. Online and phone are always on. ' \
              'Turning a channel off hides its intake options; inputs and messages already in stay.'

  before { header 'Content-Type', 'application/json' }

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:id) { phase.id }

  get 'web_api/v1/phases/:id' do
    example 'Channels are not shown to residents', document: false do
      header_token_for create(:user)
      do_request

      assert_status 200
      expect(response_data[:attributes]).not_to have_key(:channels)
    end

    example 'Get the channels of a phase as a moderator' do
      header_token_for create(:project_moderator, projects: [project])
      do_request

      assert_status 200
      expect(response_data[:attributes][:channels]).to match_array Phase::CHANNELS
    end
  end

  patch 'web_api/v1/phases/:id' do
    with_options scope: :phase do
      parameter :channels, "The channels that are on. Any of #{Phase::CHANNELS.join(', ')}.", required: false
    end

    let(:channels) { %w[paper email] }

    example 'Turn channels on and off as a moderator' do
      header_token_for create(:project_moderator, projects: [project])
      do_request

      assert_status 200
      expect(phase.reload.channels).to eq %w[paper email]
    end

    example '[error] Turn on an unknown channel', document: false do
      header_token_for create(:project_moderator, projects: [project])
      do_request(phase: { channels: %w[online fax] })

      assert_status 422
      expect(phase.reload.channels).to match_array Phase::CHANNELS
    end

    example '[error] Turn channels off as a moderator of another project', document: false do
      header_token_for create(:project_moderator)
      do_request

      assert_status 401
      expect(phase.reload.channels).to match_array Phase::CHANNELS
    end
  end
end
