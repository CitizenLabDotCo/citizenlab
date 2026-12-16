# frozen_string_literal: true

class McpServer::Tools::UpdateFolderLayout < McpServer::BaseTool
  def name = 'update_folder_layout'
  def title = 'Update folder layout'
  def annotations = McpServer::LayoutPatching::ANNOTATIONS
  def output_schema = McpServer::LayoutPatching::OUTPUT_SCHEMA

  # Kept short: MCP clients truncate long tool descriptions. The widget/format reference is
  # returned in validation-error responses instead.
  def description
    <<~DESC
      Updates a folder page's layout (a craft.js node graph) with a sparse patch: send ONLY the
      nodes you are adding or changing (each in its full final form) in `nodes`, plus
      `delete_node_ids` for removals. Never re-send unchanged nodes. The patch is merged into the
      stored graph and validated; on failure nothing is saved and the errors (with a widget
      reference) tell you what to fix. Only draft folders can be changed, except on demo and
      trial platforms.

      ALWAYS call get_folder_layout first and copy the exact shape of existing nodes. ROOT is a
      plain container with no body node: all content lives under ROOT. To add or reorder
      top-level content, send ROOT with only its `nodes` array changed. FolderTitle, FolderFiles
      and Published show this folder: leave out their folderId.

      Recipes: edit or replace = send just that node. Insert/move = send the node (with
      `parent`) AND the parent with its updated `nodes` array (order = position). Delete = ids
      in `delete_node_ids` (subtrees and linked slot nodes are removed automatically).
    DESC
  end

  def input_schema
    {
      properties: { folder_id: { type: 'string' }, **McpServer::LayoutPatching.node_params },
      required: %w[folder_id]
    }
  end

  class Runner < McpServer::BaseTool::Runner
    include McpServer::LayoutPatchable

    # The folder widgets that render the folder named by props.folderId.
    FOLDER_WIDGETS = %w[FolderTitle FolderFiles Published].freeze

    def run
      folder = ProjectFolders::Folder.find(params[:folder_id])
      # Visibility first, so nothing below says anything about a folder the user cannot see.
      authorize(folder, :show?)
      authorize_project!(folder)

      layout = ContentBuilder::Layout.find_by(
        content_buildable: folder, code: ContentBuilder::LayoutProvisioningService::FOLDER_LAYOUT_CODE
      )
      # Every folder gets its layout when created, so a missing one is a fault.
      if layout.nil?
        ErrorReporter.report_msg('Folder layout is missing', extra: { folder_id: folder.id })
        return error("Folder #{folder.id} has no layout; this needs fixing outside this tool.")
      end

      authorize(layout, :update?)
      # A disabled layout is not shown, so an edit would change nothing anyone sees.
      unless layout.enabled
        return error("Folder #{folder.id} shows its plain description, not its layout; edit that with update_folder.")
      end

      stored = layout.craftjs_json || {}
      protect_project_bound_widgets!(stored)
      protect_legacy_widgets!(stored)
      protect_gated_widgets!(stored)
      pin_folder!(stored, folder)
      graph = patched_graph(stored)
      validate!(graph)

      layout.craftjs_json = graph
      # Re-authorize with the new graph: the policy must see the fileIds the patch introduces.
      authorize(layout, :update?)
      save_layout(layout)

      response(
        "Updated layout for folder #{folder.id}",
        structured: {
          enabled: layout.enabled,
          outline: McpServer::Serializers::LayoutOutline.new(layout.craftjs_json, protected: ->(_node) { false }).entries
        }
      )
    rescue PatchError => e
      error(e.message)
    rescue ActiveRecord::RecordNotFound
      not_found_error('Folder', params[:folder_id])
    rescue ActiveRecord::RecordInvalid => e
      e.record.is_a?(ContentBuilder::LayoutImage) ? image_import_error(e.record) : invalid_record_error(e.record)
    end

    private

    def widget_specs = ContentBuilder::Craftjs::FolderWidgetSpecs::SPECS
    def root_type = 'div'
    def widget_reference(widgets) = McpServer::FolderWidgets.reference_for(widgets)

    # One already stored may be kept or deleted.
    def protect_project_bound_widgets!(stored)
      patch_nodes.each do |id, node|
        widget = resolved_name(node)
        next unless McpServer::FolderWidgets::PROJECT_BOUND_WIDGETS.include?(widget)
        next if stored[id].is_a?(Hash) && resolved_name(stored[id]) == widget

        raise PatchError, "node #{id}: #{widget} shows a project's or a custom page's content and cannot be added to a folder."
      end
    end

    # The folder widgets show this folder, as when added from the toolbox. A stored one keeps the
    # folder it already shows.
    def pin_folder!(stored, folder)
      patch_nodes.each do |id, node|
        widget = resolved_name(node)
        next unless FOLDER_WIDGETS.include?(widget)

        folder_id = node.dig('props', 'folderId')
        stored_id = stored[id].dig('props', 'folderId') if stored[id].is_a?(Hash) && resolved_name(stored[id]) == widget
        if folder_id.nil?
          node['props'] = (node['props'] || {}).merge('folderId' => stored_id || folder.id)
        elsif folder_id != folder.id && folder_id != stored_id
          raise PatchError, "node #{id}: #{widget} shows this folder; leave out folderId."
        end
      end
    end
  end
end
