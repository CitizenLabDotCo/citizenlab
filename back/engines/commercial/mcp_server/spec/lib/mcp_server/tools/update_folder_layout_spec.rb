# frozen_string_literal: true

require 'rails_helper'

describe McpServer::Tools::UpdateFolderLayout do
  let_it_be(:current_user) { create(:super_admin) }

  let(:folder) { create(:project_folder, admin_publication_attributes: { publication_status: 'draft' }) }
  let(:initial_graph) { ContentBuilder::LayoutProvisioningService.new.default_folder_craftjs_json(folder) }
  let!(:layout) { create(:layout, content_buildable: folder, code: 'project_folder_description', craftjs_json: initial_graph) }

  before { change_lifecycle_stage('active') }

  def patch(user: current_user, **params)
    run_mcp_tool(described_class, params: { folder_id: folder.id, **params }, current_user: user)
  end

  def text_node(text: { 'en' => '<p>Updated</p>' })
    craftjs_node('TextMultiloc', parent: 'ROOT', props: { 'text' => text })
  end

  def root_with(*added)
    initial_graph['ROOT'].merge('nodes' => initial_graph['ROOT']['nodes'] + added)
  end

  it 'edits a node of a draft folder' do
    response = patch(nodes: { 'TEXT' => text_node })

    expect(response).not_to be_error
    expect(layout.reload.craftjs_json.dig('TEXT', 'props', 'text', 'en')).to eq('<p>Updated</p>')
  end

  it 'refuses the layout of a published folder' do
    folder.admin_publication.update!(publication_status: 'published')

    expect(patch(nodes: { 'TEXT' => text_node })).to be_unauthorized_project
    expect(layout.reload.craftjs_json).to eq(initial_graph)
  end

  it 'refuses a disabled layout' do
    layout.update!(enabled: false)

    response = patch(nodes: { 'TEXT' => text_node })

    expect(response).to be_error
    expect(response.content.first[:text]).to include('update_folder')
  end

  it 'gives a new folder widget this folder' do
    response = patch(nodes: { 'ROOT' => root_with('FILES'), 'FILES' => craftjs_node('FolderFiles', parent: 'ROOT') })

    expect(response).not_to be_error
    expect(layout.reload.craftjs_json.dig('FILES', 'props', 'folderId')).to eq(folder.id)
  end

  it "keeps a folder widget's folder when an edit leaves it out" do
    published = initial_graph['PUBLISHED_PROJECTS'].merge('props' => { 'titleMultiloc' => { 'en' => 'Projects' } })

    response = patch(nodes: { 'PUBLISHED_PROJECTS' => published })

    expect(response).not_to be_error
    expect(layout.reload.craftjs_json.dig('PUBLISHED_PROJECTS', 'props', 'folderId')).to eq(folder.id)
  end

  it "refuses another folder's id" do
    title = initial_graph['TITLE'].merge('props' => { 'folderId' => create(:project_folder).id })

    response = patch(nodes: { 'TITLE' => title })

    expect(response).to be_error
    expect(response.content.first[:text]).to include('leave out folderId')
  end

  it 'refuses a Selection without its ids, which would crash the page' do
    selection = craftjs_node('Selection', parent: 'ROOT', props: { 'titleMultiloc' => { 'en' => 'Picks' } })

    response = patch(nodes: { 'ROOT' => root_with('SEL'), 'SEL' => selection })

    expect(response).to be_error
    expect(response.content.first[:text]).to include('props.adminPublicationIds must be a list')
  end

  it 'refuses a widget bound to a project' do
    response = patch(nodes: { 'ROOT' => root_with('AB'), 'AB' => craftjs_node('AboutBox', parent: 'ROOT') })

    expect(response).to be_error
    expect(response.content.first[:text]).to include('cannot be added to a folder')
  end

  it 'refuses a widget the folder builder does not resolve' do
    response = patch(nodes: { 'ROOT' => root_with('CTA'), 'CTA' => craftjs_node('CallToAction', parent: 'ROOT') })

    expect(response).to be_error
    expect(layout.reload.craftjs_json).to eq(initial_graph)
  end

  it "refuses a themed widget while 'themed_widgets' is off" do
    response = patch(nodes: { 'ROOT' => root_with('DIV'), 'DIV' => craftjs_node('ThemedDivider', parent: 'ROOT') })

    expect(response).to be_error
    expect(response.content.first[:text]).to include("DIV: ThemedDivider requires the 'themed_widgets' feature")
  end

  it 'returns an image import error and saves nothing when the download fails' do
    # CarrierWave's SSRF protection resolves the hostname via real DNS before WebMock intercepts
    # the request, so the host must actually resolve.
    image_url = 'https://example.com/cat.png'
    stub_request(:get, image_url).to_return(status: 404)
    image = craftjs_node('ImageMultiloc', parent: 'ROOT', props: { 'image' => { 'imageUrl' => image_url } })

    response = patch(nodes: { 'ROOT' => root_with('IMG'), 'IMG' => image })

    expect(response).to be_error
    expect(response.content.first[:text]).to include('Image import failed')
    expect(layout.reload.craftjs_json).to eq(initial_graph)
  end

  describe 'who may edit it' do
    using RSpec::Parameterized::TableSyntax

    def user_with(role)
      case role
      when :folder_moderator then create(:project_folder_moderator, project_folders: [folder])
      when :space_moderator
        space = create(:space)
        folder.update!(space:)
        create(:space_moderator, spaces: [space])
      when :other_folder_moderator then create(:project_folder_moderator)
      when :project_moderator then create(:project_moderator)
      when :resident then create(:user)
      end
    end

    where(:role, :allowed) do
      :folder_moderator       | true
      :space_moderator        | true
      :other_folder_moderator | false
      :project_moderator      | false
      :resident               | false
    end

    with_them do
      it 'edits only when allowed' do
        response = patch(user: user_with(role), nodes: { 'TEXT' => text_node })

        if allowed
          expect(response).not_to be_error
        else
          expect(response).to be_unauthorized
          expect(layout.reload.craftjs_json).to eq(initial_graph)
        end
      end
    end
  end
end
