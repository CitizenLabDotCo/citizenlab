# frozen_string_literal: true

class McpServer::Tools::GetFolderLayout < McpServer::BaseTool
  def name = 'get_folder_layout'
  def title = 'Get folder layout'
  def annotations = READ_ANNOTATIONS

  def description
    <<~DESC.squish
      Reads a folder page's layout (a craft.js node graph). Returns the raw craftjs_json plus an
      outline listing every node in visual order with its id, widget type, parent, slot and a
      text snippet — use the outline to find the node ids to target with update_folder_layout.
      enabled is false when the folder shows its plain description instead of the layout. Get
      folder ids from list_folders.
    DESC
  end

  def input_schema
    {
      properties: {
        folder_id: { type: 'string' }
      },
      required: %w[folder_id]
    }
  end

  def output_schema
    {
      type: 'object',
      properties: {
        enabled: { type: 'boolean' },
        outline: McpServer::Serializers::LayoutOutline::JSON_SCHEMA,
        craftjs_json: { type: 'object' }
      },
      required: %w[enabled outline craftjs_json]
    }
  end

  class Runner < McpServer::BaseTool::Runner
    def run
      folder = ProjectFolders::Folder.find(params[:folder_id])
      # Visibility first, so nothing below says anything about a folder the user cannot see.
      authorize(folder, :show?)

      layout = ContentBuilder::Layout.find_by(
        content_buildable: folder, code: ContentBuilder::LayoutProvisioningService::FOLDER_LAYOUT_CODE
      )
      # Every folder gets its layout when created, so a missing one is a fault.
      if layout.nil?
        ErrorReporter.report_msg('Folder layout is missing', extra: { folder_id: folder.id })
        return error("Folder #{folder.id} has no layout; this needs fixing outside this tool.")
      end

      authorize(layout, :show?)
      craftjs_json = ContentBuilder::LayoutImageService.new.render_data_images(layout.craftjs_json)

      response(
        "Layout for folder #{folder.id}",
        structured: {
          enabled: layout.enabled,
          outline: McpServer::Serializers::LayoutOutline.new(craftjs_json, protected: ->(_node) { false }).entries,
          craftjs_json: craftjs_json
        }
      )
    rescue ActiveRecord::RecordNotFound
      not_found_error('Folder', params[:folder_id])
    end
  end
end
