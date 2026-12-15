# frozen_string_literal: true

class McpServer::Tools::ListCustomPages < McpServer::BaseTool
  def name = 'list_custom_pages'
  def annotations = READ_ANNOTATIONS

  def description
    <<~DESC.squish
      Lists the platform's custom pages (user-created global static pages) for the CustomPages
      homepage widget. Returns each page's id, title and slug. With project_id, lists that
      project's own pages instead: their layouts can be edited with update_custom_page_layout,
      but the CustomPages widget does not take them.
    DESC
  end

  def input_schema
    {
      properties: {
        project_id: { type: 'string', description: "List this project's pages instead of the global ones." },
        **PAGINATION_SCHEMA
      }
    }
  end

  class Runner < McpServer::BaseTool::Runner
    def run
      scope = policy_scope(StaticPage).order(:created_at, :id)
      scope = if params[:project_id]
        scope.content_builder_pages.where(project_id: params[:project_id])
      else
        # Only global, user-created pages — the widget offers nothing else.
        scope.where(project_id: nil, code: 'custom')
      end

      paginated_response(
        'custom_pages',
        scope,
        **params.slice(:page, :per_page),
        serializer: McpServer::Serializers::StaticPage,
        params: { current_user: }
      )
    end
  end
end
