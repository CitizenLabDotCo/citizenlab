# frozen_string_literal: true

require 'rails_helper'

describe McpServer::Tools::UpdateCustomPageLayout do
  let_it_be(:current_user) { create(:super_admin) }

  def body = 'CUSTOM_PAGE_BODY'
  def title = 'CUSTOM_PAGE_TITLE'

  def patch(user: current_user, page_id: page.id, **params)
    run_mcp_tool(described_class, params: { page_id:, **params }, current_user: user)
  end

  def text_node(parent: body, text: { 'en' => '<p>Original</p>' })
    craftjs_node('TextMultiloc', parent: parent, props: { 'text' => text })
  end

  # The body node with `content_ids` as its children, the title first.
  def body_with(content_ids, graph: initial_graph)
    graph[body].merge('nodes' => [title] + content_ids)
  end

  def layout_for(page)
    ContentBuilder::Layout.find_by(content_buildable: page, code: 'custom_page')
  end

  let(:initial_graph) { custom_page_craftjs('T1' => text_node) }

  before { SettingsService.new.activate_feature!('advanced_custom_pages') }

  context 'with a page that belongs to no project' do
    let(:page) { create(:static_page, code: 'custom') }

    context 'on a demo platform' do
      before { change_lifecycle_stage('demo') }

      context 'with an existing layout' do
        let!(:layout) { create(:layout, content_buildable: page, code: 'custom_page', craftjs_json: initial_graph) }

        it 'edits a node and returns the outline with the scaffold locked' do
          response = patch(nodes: { 'T1' => text_node(text: { 'en' => '<p>Updated</p>' }) })

          expect(response).not_to be_error
          expect(layout.reload.craftjs_json.dig('T1', 'props', 'text', 'en')).to eq('<p>Updated</p>')
          locked = response.structured_content[:outline].select { |entry| entry[:locked] }.pluck(:id)
          expect(locked).to contain_exactly('ROOT', body)
        end

        it 'adds a custom page widget' do
          cta = craftjs_node('CallToAction', parent: body, props: { 'title' => { 'en' => 'Join us' } })

          response = patch(nodes: { body => body_with(%w[T1 CTA]), 'CTA' => cta })

          expect(response).not_to be_error
          expect(layout.reload.craftjs_json.dig(body, 'nodes')).to eq([title, 'T1', 'CTA'])
        end

        it 'refuses a widget the custom page builder does not resolve' do
          phases = craftjs_node('PhasesWidget', parent: body)

          response = patch(nodes: { body => body_with(%w[T1 PH]), 'PH' => phases })

          expect(response).to be_error
          expect(layout.reload.craftjs_json).to eq(initial_graph)
        end

        describe 'scaffold and title' do
          it 'refuses deleting the body' do
            response = patch(delete_node_ids: [body])

            expect(response).to be_error
            expect(response.content.first[:text]).to include('fixed page scaffold')
          end

          it 'lets the title move and be hidden' do
            hidden_title = initial_graph[title].merge('props' => { 'showTitle' => false })

            response = patch(nodes: { body => initial_graph[body].merge('nodes' => ['T1', title]), title => hidden_title })

            expect(response).not_to be_error
            expect(layout.reload.craftjs_json.dig(body, 'nodes')).to eq(['T1', title])
            expect(layout.craftjs_json.dig(title, 'props', 'showTitle')).to be(false)
          end

          it 'refuses deleting the title' do
            response = patch(delete_node_ids: [title])

            expect(response).to be_error
            expect(response.content.first[:text]).to include('cannot be deleted', 'showTitle')
            expect(layout.reload.craftjs_json).to have_key(title)
          end

          it 'refuses deleting a parent that holds the title' do
            graph = initial_graph.merge(
              body => initial_graph[body].merge('nodes' => %w[TC T1]),
              'TC' => craftjs_node('TwoColumn', parent: body, linkedNodes: { 'left' => 'L', 'right' => 'R' }),
              'L' => craftjs_node('Container', parent: 'TC', isCanvas: true, nodes: [title]),
              'R' => craftjs_node('Container', parent: 'TC', isCanvas: true),
              title => initial_graph[title].merge('parent' => 'L')
            )
            layout.update!(craftjs_json: graph)

            response = patch(delete_node_ids: ['TC'])

            expect(response).to be_error
            expect(response.content.first[:text]).to include('cannot be deleted')
          end

          it 'refuses a second title' do
            response = patch(nodes: { body => body_with(%w[T1 TITLE2]), 'TITLE2' => craftjs_node('CustomPageTitle', parent: body) })

            expect(response).to be_error
            expect(response.content.first[:text]).to include('one CustomPageTitle')
          end

          it 'keeps the title undeletable in the builder whatever the patch sends' do
            response = patch(nodes: { title => initial_graph[title].merge('custom' => { 'deletable' => true }) })

            expect(response).not_to be_error
            expect(layout.reload.craftjs_json.dig(title, 'custom', 'deletable')).to be(false)
          end

          it 'refuses changing the page title through the layout' do
            renamed = initial_graph[title].merge('props' => { 'showTitle' => true, 'title' => { 'en' => 'New name' } })

            response = patch(nodes: { title => renamed })

            expect(response).to be_error
            expect(response.content.first[:text]).to include('takes only showTitle')
          end
        end

        describe "widgets behind 'advanced_custom_pages'" do
          let(:cta) { craftjs_node('CallToAction', parent: body) }

          it 'refuses adding one while the feature is off' do
            SettingsService.new.deactivate_feature!('advanced_custom_pages')

            response = patch(nodes: { body => body_with(%w[T1 CTA]), 'CTA' => cta })

            expect(response).to be_error
            expect(response.content.first[:text]).to include("CTA: CallToAction requires the 'advanced_custom_pages' feature")
          end

          it 'lets one already on the page be edited while the feature is off' do
            layout.update!(craftjs_json: initial_graph.merge(body => body_with(%w[T1 CTA]), 'CTA' => cta))
            SettingsService.new.deactivate_feature!('advanced_custom_pages')

            response = patch(nodes: { 'CTA' => cta.merge('props' => { 'title' => { 'en' => 'Edited' } }) })

            expect(response).not_to be_error
          end
        end

        it "refuses a themed widget while 'themed_widgets' is off" do
          divider = craftjs_node('ThemedDivider', parent: body)

          response = patch(nodes: { body => body_with(%w[T1 DIV]), 'DIV' => divider })

          expect(response).to be_error
          expect(response.content.first[:text]).to include("DIV: ThemedDivider requires the 'themed_widgets' feature")
        end

        context 'importing a remote image' do
          # CarrierWave's SSRF protection resolves the hostname via real DNS before
          # WebMock intercepts the request, so the host must actually resolve.
          let(:image_url) { 'https://example.com/cat.png' }
          let(:image_patch) do
            image = craftjs_node('ImageMultiloc', parent: body, props: { 'image' => { 'imageUrl' => image_url } })
            { body => body_with(%w[T1 IMG]), 'IMG' => image }
          end

          it 'imports a new image from a public imageUrl' do
            stub_request(:get, image_url).to_return(
              status: 200,
              body: Rails.root.join('spec/fixtures/logo.png').binread,
              headers: { 'Content-Type' => 'image/png' }
            )

            response = patch(nodes: image_patch)

            expect(response).not_to be_error
            image_props = layout.reload.craftjs_json.dig('IMG', 'props', 'image')
            expect(image_props['dataCode']).to be_present
            expect(image_props).not_to have_key('imageUrl')
          end

          it 'returns an image import error and saves nothing when the download fails' do
            stub_request(:get, image_url).to_return(status: 404)

            response = patch(nodes: image_patch)

            expect(response).to be_error
            expect(response.content.first[:text]).to include('Image import failed')
            expect(layout.reload.craftjs_json).to eq(initial_graph)
          end
        end

        it 'refuses a widget whose list prop is missing, which would crash the page' do
          pages = craftjs_node('CustomPages', parent: body, props: { 'titleMultiloc' => { 'en' => 'Pages' } })

          response = patch(nodes: { body => body_with(%w[T1 CP]), 'CP' => pages })

          expect(response).to be_error
          expect(response.content.first[:text]).to include('props.customPages must be a list')
          expect(layout.reload.craftjs_json).to eq(initial_graph)
        end

        it "refuses a project page's widget" do
          response = patch(nodes: { body => body_with(%w[T1 AB]), 'AB' => craftjs_node('AboutBox', parent: body) })

          expect(response).to be_error
          expect(response.content.first[:text]).to include("AboutBox is only for a project's page")
        end

        it 'refuses an events list of the current project' do
          events = craftjs_node('EventsList', parent: body, props: { 'source' => 'currentProject' })

          response = patch(nodes: { body => body_with(%w[T1 EV]), 'EV' => events })

          expect(response).to be_error
          expect(response.content.first[:text]).to include('cannot show "currentProject"')
        end

        it 'refuses a folder on the published projects widget' do
          published = craftjs_node('Published', parent: body, props: { 'folderId' => SecureRandom.uuid })

          response = patch(nodes: { body => body_with(%w[T1 PUB]), 'PUB' => published })

          expect(response).to be_error
          expect(response.content.first[:text]).to include('leave out folderId')
        end
      end

      it 'creates the layout of a page that has none yet, from its content' do
        response = patch(nodes: {})

        expect(response).not_to be_error
        expect(layout_for(page).craftjs_json).to include('ROOT', body, title)
      end

      it 'refuses a page that is not built with the content builder' do
        terms = create(:static_page, code: 'terms-and-conditions', slug: 'terms-and-conditions')

        response = patch(page_id: terms.id, nodes: {})

        expect(response).to be_error
        expect(response.content.first[:text]).to include('not built with the content builder')
      end
    end

    context 'on an active platform' do
      let!(:layout) { create(:layout, content_buildable: page, code: 'custom_page', craftjs_json: initial_graph) }

      it 'refuses to edit the layout' do
        change_lifecycle_stage('active')

        response = patch(nodes: { 'T1' => text_node(text: { 'en' => '<p>Updated</p>' }) })

        expect(response).to be_error
        expect(response.content.first[:text]).to include('demo and trial')
        expect(layout.reload.craftjs_json).to eq(initial_graph)
      end
    end
  end

  context "with a project's page" do
    let(:project) { create(:project, admin_publication_attributes: { publication_status: 'draft' }) }
    let(:page) { create(:static_page, code: 'custom', project:) }
    let!(:layout) { create(:layout, content_buildable: page, code: 'custom_page', craftjs_json: initial_graph) }

    before { change_lifecycle_stage('active') }

    it 'edits the page of a draft project' do
      response = patch(nodes: { 'T1' => text_node(text: { 'en' => '<p>Updated</p>' }) })

      expect(response).not_to be_error
      expect(layout.reload.craftjs_json.dig('T1', 'props', 'text', 'en')).to eq('<p>Updated</p>')
    end

    it 'gives a new events list the project events' do
      response = patch(nodes: { body => body_with(%w[T1 EV]), 'EV' => craftjs_node('EventsList', parent: body) })

      expect(response).not_to be_error
      expect(layout.reload.craftjs_json.dig('EV', 'props')).to include('source' => 'currentProject', 'limit' => 'all')
    end

    it "keeps a stored events list's source when an edit leaves it out" do
      events = craftjs_node('EventsList', parent: body, props: { 'source' => 'currentProject', 'limit' => 'all' })
      layout.update!(craftjs_json: initial_graph.merge(body => body_with(%w[T1 EV]), 'EV' => events))

      response = patch(nodes: { 'EV' => events.merge('props' => { 'titleMultiloc' => { 'en' => 'Events' } }) })

      expect(response).not_to be_error
      expect(layout.reload.craftjs_json.dig('EV', 'props'))
        .to eq('source' => 'currentProject', 'titleMultiloc' => { 'en' => 'Events' })
    end

    it "accepts a project page's widget" do
      response = patch(nodes: { body => body_with(%w[T1 AB]), 'AB' => craftjs_node('AboutBox', parent: body) })

      expect(response).not_to be_error
    end

    it 'refuses the page of a published project' do
      project.admin_publication.update!(publication_status: 'published')

      response = patch(nodes: { 'T1' => text_node(text: { 'en' => '<p>Updated</p>' }) })

      expect(response).to be_unauthorized_project
      expect(layout.reload.craftjs_json).to eq(initial_graph)
    end

    it 'refuses a page the user cannot see before creating its missing layout' do
      layout.destroy!

      response = patch(user: create(:user), nodes: {})

      expect(response).to be_unauthorized
      expect(layout_for(page)).to be_nil
    end

    describe 'who may edit it' do
      using RSpec::Parameterized::TableSyntax

      def user_with(role)
        case role
        when :project_moderator then create(:project_moderator, projects: [project])
        when :folder_moderator
          folder = create(:project_folder)
          project.update!(folder:)
          create(:project_folder_moderator, project_folders: [folder])
        when :space_moderator
          space = create(:space)
          project.update!(space:)
          create(:space_moderator, spaces: [space])
        when :other_project_moderator then create(:project_moderator)
        when :resident then create(:user)
        end
      end

      where(:role, :allowed) do
        :project_moderator       | true
        :folder_moderator        | true
        :space_moderator         | true
        :other_project_moderator | false
        :resident                | false
      end

      with_them do
        it 'edits only when allowed' do
          response = patch(user: user_with(role), nodes: { 'T1' => text_node(text: { 'en' => '<p>Updated</p>' }) })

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
end
