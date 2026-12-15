# frozen_string_literal: true

require 'rails_helper'

describe McpServer::Tools::ListCustomPages do
  let(:current_user) { create(:super_admin) }

  # The factories write titles in en and nl-BE, and only the tenant's locales are returned.
  before do
    config = AppConfiguration.instance
    config.settings['core']['locales'] = %w[en nl-BE]
    config.save!
  end

  def list(params = {})
    run_mcp_tool(described_class, params:, current_user:)
  end

  it 'lists global custom pages, excluding built-in and project-scoped pages' do
    custom = create(:static_page, code: 'custom')
    builtin = create(:static_page, code: 'about', slug: 'about')
    project_scoped = create(:static_page, :project_scoped, code: 'custom')

    response = list

    expect(response).not_to be_error
    ids = response.structured_content[:data].pluck(:id)
    expect(ids).to include(custom.id)
    expect(ids).not_to include(builtin.id, project_scoped.id)

    expect(response.structured_content[:data].find { |d| d[:id] == custom.id })
      .to include(title_multiloc: custom.title_multiloc, slug: custom.slug)
  end

  it "lists a project's own pages when given its id" do
    project_page = create(:static_page, :project_scoped, code: 'custom')
    other_project_page = create(:static_page, :project_scoped, code: 'custom')
    global = create(:static_page, code: 'custom')

    ids = list(project_id: project_page.project_id).structured_content[:data].pluck(:id)

    expect(ids).to eq([project_page.id])
    expect(ids).not_to include(other_project_page.id, global.id)
  end

  it 'lists no page of a project the user cannot see' do
    project_page = create(:static_page, :project_scoped, code: 'custom')
    project_page.project.admin_publication.update!(publication_status: 'draft')

    response = run_mcp_tool(described_class, params: { project_id: project_page.project_id }, current_user: create(:user))

    expect(response.structured_content[:data]).to be_empty
  end

  it_behaves_like 'a paginated list tool'
end
