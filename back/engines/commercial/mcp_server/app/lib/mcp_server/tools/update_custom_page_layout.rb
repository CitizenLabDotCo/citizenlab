# frozen_string_literal: true

class McpServer::Tools::UpdateCustomPageLayout < McpServer::BaseTool
  def name = 'update_custom_page_layout'
  def title = 'Update custom page layout'
  def annotations = McpServer::LayoutPatching::ANNOTATIONS
  def output_schema = McpServer::LayoutPatching::OUTPUT_SCHEMA

  # Kept short: MCP clients truncate long tool descriptions. The widget/format reference is
  # returned in validation-error responses instead.
  def description
    <<~DESC
      Updates a custom page's layout (a craft.js node graph) with a sparse patch: send ONLY the
      nodes you are adding or changing (each in its full final form) in `nodes`, plus
      `delete_node_ids` for removals. Never re-send unchanged nodes. The patch is merged into the
      stored graph and validated; on failure nothing is saved and the errors (with a widget
      reference) tell you what to fix. A page that belongs to no project can only be changed on
      demo and trial platforms; a project's page follows its project's rules.

      ALWAYS call get_custom_page_layout first and copy the exact shape of existing nodes. The
      scaffold (ROOT and the CustomPageBody node) is fixed; ALL content lives inside the
      CustomPageBody node, including the page's one CustomPageTitle, which can be moved or
      hidden (showTitle) but never deleted. To add or reorder top-level content, also send the
      body node with only its `nodes` array changed. A page with no layout yet gets one,
      derived from its content, on the first call.

      Recipes: edit or replace = send just that node. Insert/move = send the node (with
      `parent`) AND the parent with its updated `nodes` array (order = position). Delete = ids
      in `delete_node_ids` (subtrees and linked slot nodes are removed automatically).
    DESC
  end

  def input_schema
    {
      properties: { page_id: { type: 'string' }, **McpServer::LayoutPatching.node_params },
      required: %w[page_id]
    }
  end

  class Runner < McpServer::BaseTool::Runner
    include McpServer::LayoutPatchable
    include McpServer::LayoutScaffoldGuards

    TITLE_WIDGET = 'CustomPageTitle'

    # The widgets the custom page toolbox offers only with 'advanced_custom_pages' on. Most of
    # them render without it, so the toolbox is the only gate.
    ADVANCED_WIDGETS = %w[
      ProjectsByFilter Selection OpenToParticipation FinishedOrArchived FollowedItems Areas
      Published Spotlight CustomPages EventsList CallToAction
    ].freeze

    # What the toolbox gives a new events widget on a project's page: that project's events.
    PROJECT_EVENTS_PROPS = {
      'source' => 'currentProject',
      'timeFilters' => %w[upcoming past],
      'limit' => 'all',
      'showEmptyMessage' => true
    }.freeze

    def run
      page = StaticPage.find(params[:page_id])
      # Visibility first, so nothing below says anything about a page the user cannot see.
      authorize(page, :show?)
      return error("Page #{page.id} is not built with the content builder, so it has no layout.") unless page.content_builder_page?

      # A page of no project is live like the homepage; a project's page follows its project.
      if page.project
        authorize_project!(page.project)
      elsif !published_writable_platform?
        return demo_only_error('Updating a page that belongs to no project')
      end

      layout = find_or_create_layout(page)
      authorize(layout, :update?)

      stored = layout.craftjs_json || {}
      protect_scaffold!(stored)
      protect_title_props!
      protect_legacy_widgets!(stored)
      protect_gated_widgets!(stored)
      protect_project_page_widgets!(stored, page)
      pin_events!(stored, page)
      protect_published_folder!(stored)
      graph = patched_graph(stored)
      protect_content_placement!(graph)
      protect_title!(stored, graph)
      keep_title_undeletable!(graph)
      validate!(graph)

      layout.craftjs_json = graph
      # Re-authorize with the new graph: the policy must see the fileIds the patch introduces.
      authorize(layout, :update?)
      save_layout(layout)

      response(
        "Updated layout for custom page #{page.id}",
        structured: {
          enabled: layout.enabled,
          outline: McpServer::Serializers::LayoutOutline.new(
            layout.craftjs_json, protected: ContentBuilder::CustomPageLayoutService.method(:scaffold?)
          ).entries
        }
      )
    rescue PatchError => e
      error(e.message)
    rescue ActiveRecord::RecordNotFound
      not_found_error('Custom page', params[:page_id])
    rescue ActiveRecord::RecordInvalid => e
      e.record.is_a?(ContentBuilder::LayoutImage) ? image_import_error(e.record) : invalid_record_error(e.record)
    end

    private

    def widget_specs = ContentBuilder::Craftjs::WidgetSpecs::CUSTOM_PAGE_SPECS
    def root_type = ContentBuilder::CustomPageLayoutService::ROOT_TYPE
    def widget_reference(widgets) = McpServer::CustomPageWidgets.reference_for(widgets)
    def page_layout_service = ContentBuilder::CustomPageLayoutService

    def gated_widgets
      super.merge(ADVANCED_WIDGETS.index_with('advanced_custom_pages'))
    end

    # Older pages have no layout until first opened in the builder, which then derives one from
    # the page's content. This does the same, once the user may edit the page.
    def find_or_create_layout(page)
      code = ContentBuilder::CustomPageLayoutService::CODE
      layout = ContentBuilder::Layout.find_by(content_buildable: page, code: code)
      return layout if layout

      authorize(page, :update?)
      ContentBuilder::LayoutProvisioningService.new.ensure_custom_page!(page)
      ContentBuilder::Layout.find_by!(content_buildable: page, code: code)
    end

    # The title text is the page's own title, which the builder commits from a `title` prop when
    # an admin saves; only `showTitle` belongs in the layout.
    def protect_title_props!
      patch_nodes.each do |id, node|
        next unless resolved_name(node) == TITLE_WIDGET

        extra = (node['props'] || {}).keys - %w[showTitle]
        next if extra.none?

        raise PatchError, "node #{id}: a CustomPageTitle takes only showTitle, not #{extra.join(', ')}. " \
                          "Its text is the page's title, which is changed in the admin."
      end
    end

    # The page keeps its one title: it can be moved or hidden, never deleted or doubled. A
    # second one would be ignored by the builder, which reads the first it finds.
    def protect_title!(stored, graph)
      stored_titles = title_ids(stored)
      titles = title_ids(graph)

      if (stored_titles - titles).any?
        raise PatchError, "node #{(stored_titles - titles).join(', ')}: the CustomPageTitle cannot be " \
                          'deleted or replaced (also not inside a deleted parent). Hide it with ' \
                          '"showTitle":false instead.'
      end
      return if titles.size <= [stored_titles.size, 1].max

      raise PatchError, "A page has one CustomPageTitle; remove the extra: #{(titles - stored_titles).join(', ')}."
    end

    # The builder offers to delete any node not marked undeletable, and nothing re-adds a deleted
    # title, so a patch cannot lift the marker.
    def keep_title_undeletable!(graph)
      title_ids(graph).each do |id|
        custom = graph[id]['custom'].is_a?(Hash) ? graph[id]['custom'] : {}
        graph[id]['custom'] = custom.merge('deletable' => false)
      end
    end

    def title_ids(graph)
      graph.select { |_id, node| node.is_a?(Hash) && resolved_name(node) == TITLE_WIDGET }.keys
    end

    # The toolbox offers these only on a project's page, as they show that project's content.
    # One already stored elsewhere may be kept or deleted.
    def protect_project_page_widgets!(stored, page)
      return if page.project

      patch_nodes.each do |id, node|
        widget = resolved_name(node)
        next unless McpServer::CustomPageWidgets::PROJECT_PAGE_ONLY_WIDGETS.include?(widget)
        next if stored[id].is_a?(Hash) && resolved_name(stored[id]) == widget

        raise PatchError, "node #{id}: #{widget} is only for a project's page; this page belongs to no project."
      end
    end

    # An events widget showing "the current project" never loads on a page of no project. On a
    # project's page a new one shows that project's events, as from the toolbox. An edit that
    # leaves out the source keeps the stored one, which the widget would otherwise drop for "all".
    def pin_events!(stored, page)
      patch_nodes.each do |id, node|
        next unless resolved_name(node) == ContentBuilder::Craftjs::Nodes::EVENTS_WIDGET_NAME

        props = node['props'] || {}
        stored_node = stored[id] if stored[id].is_a?(Hash) && resolved_name(stored[id]) == resolved_name(node)
        if page.project.nil? && props['source'] == 'currentProject' && stored_node&.dig('props', 'source') != 'currentProject'
          raise PatchError, "node #{id}: this page belongs to no project, so an EventsList cannot show " \
                            '"currentProject". Use "all" or a filtered source.'
        end
        next if props.key?('source')

        if stored_node
          node['props'] = (stored_node['props'] || {}).slice('source', 'ids').merge(props)
        elsif page.project
          node['props'] = PROJECT_EVENTS_PROPS.deep_dup.merge(props)
        end
      end
    end

    # The custom page toolbox never sets a folder on the published projects widget; with one it
    # lists that folder's projects, archived ones included.
    def protect_published_folder!(stored)
      patch_nodes.each do |id, node|
        next unless resolved_name(node) == 'Published'

        folder_id = node.dig('props', 'folderId')
        next if folder_id.nil? || (stored[id].is_a?(Hash) && stored[id].dig('props', 'folderId') == folder_id)

        raise PatchError, "node #{id}: on a custom page, Published lists the platform's projects; leave out folderId."
      end
    end
  end
end
