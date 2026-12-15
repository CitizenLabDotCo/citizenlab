# frozen_string_literal: true

require 'rails_helper'

describe McpServer::Tools::GetCustomPageLayout do
  let_it_be(:current_user) { create(:super_admin) }

  let(:page) { create(:static_page, code: 'custom') }
  let(:craftjs_json) do
    custom_page_craftjs(
      'T1' => craftjs_node('TextMultiloc', parent: 'CUSTOM_PAGE_BODY', props: { 'text' => { 'en' => '<p>Hello</p>' } })
    )
  end

  def get(user: current_user, page_id: page.id)
    run_mcp_tool(described_class, params: { page_id: }, current_user: user)
  end

  context 'when the page has a layout' do
    let!(:layout) { create(:layout, content_buildable: page, code: 'custom_page', craftjs_json: craftjs_json) }

    it 'returns the layout and an outline in visual order' do
      response = get

      expect(response).not_to be_error
      structured = response.structured_content
      expect(structured[:enabled]).to eq(layout.enabled)
      expect(structured[:outline].pluck(:id)).to eq(%w[ROOT CUSTOM_PAGE_BODY CUSTOM_PAGE_TITLE T1])
      expect(structured[:craftjs_json]).to eq(layout.craftjs_json)
    end

    it 'marks only the root and the body as locked: the title can be moved' do
      locked = get.structured_content[:outline].to_h { |entry| [entry[:id], entry[:locked]] }

      expect(locked).to eq('ROOT' => true, 'CUSTOM_PAGE_BODY' => true, 'CUSTOM_PAGE_TITLE' => nil, 'T1' => nil)
    end
  end

  describe 'a page that has no layout yet' do
    using RSpec::Parameterized::TableSyntax

    where(:stage, :project_status, :hint) do
      'demo'   | nil         | 'update_custom_page_layout creates it'
      'active' | 'draft'     | 'update_custom_page_layout creates it'
      'active' | nil         | 'opens the page in the page builder'
      'active' | 'published' | 'opens the page in the page builder'
    end

    with_them do
      it 'points to the tool only where it may create the layout' do
        change_lifecycle_stage(stage)
        if project_status
          project = create(:project, admin_publication_attributes: { publication_status: project_status })
          page.update!(project:)
        end

        response = get

        expect(response).to be_error
        expect(response.content.first[:text]).to include('has no layout yet', hint)
      end
    end
  end

  it 'refuses a page that is not built with the content builder' do
    terms = create(:static_page, code: 'terms-and-conditions', slug: 'terms-and-conditions')

    response = get(page_id: terms.id)

    expect(response).to be_error
    expect(response.content.first[:text]).to include('not built with the content builder')
  end

  it 'does not show the page of a project the user cannot see, even when it has no layout' do
    draft_page = create(:static_page, :project_scoped, code: 'custom')
    draft_page.project.admin_publication.update!(publication_status: 'draft')

    response = get(user: create(:user), page_id: draft_page.id)

    expect(response).to be_unauthorized
  end

  it 'returns an error for an unknown page' do
    response = get(page_id: SecureRandom.uuid)

    expect(response).to be_error
    expect(response.content.first[:text]).to match(/not found/i)
  end
end
