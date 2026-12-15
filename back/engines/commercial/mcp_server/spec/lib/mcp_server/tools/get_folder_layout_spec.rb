# frozen_string_literal: true

require 'rails_helper'

describe McpServer::Tools::GetFolderLayout do
  let_it_be(:current_user) { create(:super_admin) }

  let(:folder) { create(:project_folder) }

  def get(user: current_user, folder_id: folder.id)
    run_mcp_tool(described_class, params: { folder_id: }, current_user: user)
  end

  context 'when the folder has a layout' do
    let!(:layout) do
      create(
        :layout,
        content_buildable: folder,
        code: 'project_folder_description',
        craftjs_json: ContentBuilder::LayoutProvisioningService.new.default_folder_craftjs_json(folder)
      )
    end

    it 'returns the layout and an outline in visual order, with nothing locked' do
      response = get

      expect(response).not_to be_error
      structured = response.structured_content
      expect(structured[:enabled]).to be(true)
      expect(structured[:outline].pluck(:id)).to eq(%w[ROOT TITLE TEXT PUBLISHED_PROJECTS])
      expect(structured[:outline].pluck(:locked).compact).to be_empty
      expect(structured[:craftjs_json]).to eq(layout.craftjs_json)
    end

    it 'does not show the layout of a folder the user cannot see' do
      folder.admin_publication.update!(publication_status: 'draft')

      expect(get(user: create(:user))).to be_unauthorized
    end
  end

  it 'reports a folder without a layout' do
    allow(ErrorReporter).to receive(:report_msg)

    response = get

    expect(response).to be_error
    expect(response.content.first[:text]).to include('has no layout')
    expect(ErrorReporter).to have_received(:report_msg).with('Folder layout is missing', extra: { folder_id: folder.id })
  end

  it 'returns an error for an unknown folder' do
    response = get(folder_id: SecureRandom.uuid)

    expect(response).to be_error
    expect(response.content.first[:text]).to match(/not found/i)
  end
end
