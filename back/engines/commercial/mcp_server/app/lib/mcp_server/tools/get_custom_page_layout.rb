# frozen_string_literal: true

class McpServer::Tools::GetCustomPageLayout < McpServer::BaseTool
  def name = 'get_custom_page_layout'
  def title = 'Get custom page layout'
  def annotations = READ_ANNOTATIONS

  def description
    <<~DESC.squish
      Reads a custom page's layout (a craft.js node graph). Returns the raw craftjs_json plus an
      outline listing every node in visual order with its id, widget type, parent, slot and a
      text snippet — use the outline to find the node ids to target with
      update_custom_page_layout. Outline entries marked locked are the fixed page scaffold; the
      editable content is the subtree of the CustomPageBody node. Get page ids from
      list_custom_pages (with project_id for a project's own pages).
    DESC
  end

  def input_schema
    {
      properties: {
        page_id: { type: 'string' }
      },
      required: %w[page_id]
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
      page = StaticPage.find(params[:page_id])
      # Visibility first, so nothing below says anything about a page the user cannot see.
      authorize(page, :show?)
      return error("Page #{page.id} is not built with the content builder, so it has no layout.") unless page.content_builder_page?

      layout = ContentBuilder::Layout.find_by(content_buildable: page, code: ContentBuilder::CustomPageLayoutService::CODE)
      # Older pages get their layout only when first opened in the builder.
      return no_layout_error(page) if layout.nil?

      authorize(layout, :show?)
      craftjs_json = ContentBuilder::LayoutImageService.new.render_data_images(layout.craftjs_json)

      response(
        "Layout for custom page #{page.id}",
        structured: {
          enabled: layout.enabled,
          outline: McpServer::Serializers::LayoutOutline.new(
            craftjs_json, protected: ContentBuilder::CustomPageLayoutService.method(:scaffold?)
          ).entries,
          craftjs_json: craftjs_json
        }
      )
    rescue ActiveRecord::RecordNotFound
      not_found_error('Custom page', params[:page_id])
    end

    private

    # Points to update_custom_page_layout only where it may create the layout: the same rule it
    # applies before writing.
    def no_layout_error(page)
      creatable = published_writable_platform? || page.project&.admin_publication&.draft?
      return error(<<~MSG.squish) if creatable
        Page #{page.id} has no layout yet. update_custom_page_layout creates it from the page's
        content: call it with no nodes, then read the layout again.
      MSG

      error(<<~MSG.squish)
        Page #{page.id} has no layout yet, and it is live, so it cannot be created through MCP on
        this platform. It gets one when an admin opens the page in the page builder.
      MSG
    end
  end
end
