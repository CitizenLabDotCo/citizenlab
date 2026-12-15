# frozen_string_literal: true

class McpServer::Tools::UpdateProjectLayout < McpServer::BaseTool
  def name = 'update_project_layout'
  def title = 'Update project page layout'
  def annotations = McpServer::LayoutPatching::ANNOTATIONS
  def output_schema = McpServer::LayoutPatching::OUTPUT_SCHEMA

  # Kept short: MCP clients truncate long tool descriptions. The widget/format
  # reference is returned in validation-error responses instead.
  def description
    <<~DESC
      Updates a project's page layout (a craft.js node graph) with a sparse patch: send
      ONLY the nodes you are adding or changing (each in its full final form) in `nodes`,
      plus `delete_node_ids` for removals. Never re-send unchanged nodes. The patch is
      merged into the stored graph and validated; on failure nothing is saved and the
      errors (with a widget reference) tell you what to fix.

      ALWAYS call get_project_layout first and copy the exact shape of existing nodes. The
      page scaffold (root, banner, title, body) is fixed; ALL your content lives
      inside the ProjectPageBody node. To add or reorder top-level content, also send
      that node with only its `nodes` array changed and everything else identical; to
      remove top-level content use `delete_node_ids`. To change the project title or
      header image use update_project instead.

      Recipes: edit or replace = send just that node (no delete needed). Insert/move = send
      the node (with `parent` set) AND the parent with its updated `nodes` array (order =
      position); when moving between parents also send the old parent without the id.
      Delete = ids in `delete_node_ids` (subtrees and linked slot nodes are removed and
      detached automatically).

      Design: separate sections with WhiteSpace nodes (medium between sections, small within,
      withDivider at strong breaks). Use TwoColumn/ThreeColumn for parallel content,
      AccordionMultiloc (body in its linked Container) for FAQs and concerns, ButtonMultiloc
      for calls to action, AboutBox near the end. Avoid all-text pages. PhasesWidget and
      EventsList render the project's phases and events wherever you place them in the
      body — reorder or remove them, but never rebuild them as content.
    DESC
  end

  def input_schema
    {
      properties: { project_id: { type: 'string' }, **McpServer::LayoutPatching.node_params },
      required: %w[project_id]
    }
  end

  class Runner < McpServer::BaseTool::Runner
    include McpServer::LayoutPatchable
    include McpServer::LayoutScaffoldGuards

    # Scaffold widgets rendered from the project record; changed via update_project instead.
    PROJECT_RECORD_WIDGETS = ContentBuilder::ProjectPageLayoutService::PROJECT_RECORD_WIDGETS

    def run
      project = Project.find(params[:project_id])
      authorize_project!(project)

      layout = ContentBuilder::Layout.find_by(
        content_buildable: project,
        code: ContentBuilder::ProjectPageLayoutService::CODE
      )
      # There should always be a page layout, but covering just in case.
      if layout.nil?
        ErrorReporter.report_msg('Project page layout is missing', extra: { project_id: project.id })
        return error(
          "Project #{project.id} has no page layout. It should have been provisioned " \
          'at project creation; this needs fixing outside this tool.'
        )
      end

      # Authorize before any stored-graph data can flow into a response.
      authorize(layout, :update?)

      stored = layout.craftjs_json || {}
      protect_project_record_widgets!(stored)
      protect_scaffold!(stored)
      protect_legacy_widgets!(stored)
      protect_gated_widgets!(stored)
      pin_events_to_project!
      graph = patched_graph(stored)
      protect_content_placement!(graph)
      validate!(graph)

      layout.craftjs_json = graph
      # Re-authorize with the new graph: the policy must see the fileIds the patch introduces.
      authorize(layout, :update?)
      save_layout(layout)

      response(
        "Updated page layout for project #{project.id}",
        structured: {
          enabled: layout.enabled,
          outline: McpServer::Serializers::LayoutOutline.new(layout.craftjs_json).entries
        }
      )
    rescue PatchError => e
      error(e.message)
    rescue ActiveRecord::RecordNotFound
      not_found_error('Project', params[:project_id])
    rescue ActiveRecord::RecordInvalid => e
      e.record.is_a?(ContentBuilder::LayoutImage) ? image_import_error(e.record) : invalid_record_error(e.record)
    end

    private

    def widget_specs = ContentBuilder::Craftjs::WidgetSpecs::PROJECT_PAGE_SPECS
    def root_type = ContentBuilder::ProjectPageLayoutService::ROOT_TYPE
    def widget_reference(widgets) = McpServer::LayoutWidgets.reference_for(widgets)
    def page_layout_service = ContentBuilder::ProjectPageLayoutService

    # The project title and header image render from the project record, not from layout props.
    def protect_project_record_widgets!(stored)
      patch_nodes.each do |id, node|
        names = [stored[id], node].compact.map { |n| resolved_name(n) }
        next unless names.intersect?(PROJECT_RECORD_WIDGETS)

        raise PatchError, "node #{id}: the project title and header image are project attributes, " \
                          'not layout content. Change them with the update_project tool ' \
                          '(title_multiloc / remote_header_bg_url).'
      end
    end

    # Like the builder, an events widget here shows the project's own events, so a node sent without
    # them gets the project defaults (the widget alone would list every project's events), and any
    # other source is refused.
    def pin_events_to_project!
      patch_nodes.each do |id, node|
        next unless resolved_name(node) == ContentBuilder::Craftjs::Nodes::EVENTS_WIDGET_NAME

        props = node['props'] || {}
        source = props['source']
        if source && source != 'currentProject'
          raise PatchError, "node #{id}: an EventsList on a project page shows that project's events; " \
                            "its source must be \"currentProject\", not \"#{source}\"."
        end

        node['props'] = ContentBuilder::ProjectPageLayoutService::EVENTS_PROPS.deep_dup.merge(props)
      end
    end
  end
end
