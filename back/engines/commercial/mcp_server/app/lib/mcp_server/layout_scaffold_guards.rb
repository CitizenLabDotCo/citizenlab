# frozen_string_literal: true

# Guards for layout-editing MCP tools whose page has a fixed scaffold: regions the builder
# never lets an admin add, move or delete, with all content inside one body region. Mixed
# into a Runner next to McpServer::LayoutPatchable. The host implements #page_layout_service,
# the layout service whose SCAFFOLD_WIDGETS, BODY_WIDGET and .scaffold? describe the scaffold.
module McpServer::LayoutScaffoldGuards
  PatchError = McpServer::LayoutPatchable::PatchError

  private

  # Scaffold nodes may not be deleted, added or edited. The one exception is the
  # body node's `nodes` array, which is the page's top-level content.
  def protect_scaffold!(stored)
    deleted = delete_node_ids.find { |id| page_layout_service.scaffold?(stored[id]) }
    if deleted
      raise PatchError, "node #{deleted}: #{resolved_name(stored[deleted])} is part of the fixed " \
                        'page scaffold and cannot be deleted.'
    end

    body_widget = page_layout_service::BODY_WIDGET
    patch_nodes.each do |id, node|
      names = [stored[id], node].compact.map { |n| resolved_name(n) }.uniq
      next unless names.intersect?(page_layout_service::SCAFFOLD_WIDGETS)

      unless stored.key?(id) && names == [body_widget]
        raise PatchError, "node #{id}: #{names.join('/')} is part of the fixed page scaffold and " \
                          'cannot be added or edited. The only scaffold node a patch may send is ' \
                          "the existing #{body_widget} node, to update its `nodes`."
      end

      # Only the body's `nodes` array may change; every other key must come back unchanged.
      changed = (stored[id].keys | node.keys).excluding('nodes').reject { |key| stored[id][key] == node[key] }
      next if changed.none?

      raise PatchError, "node #{id}: only the `nodes` array of the #{body_widget} node may " \
                        "change, but this patch also changes: #{changed.join(', ')}. Re-send the " \
                        'node exactly as it is stored, with only `nodes` edited.'
    end
  end

  # Patched content must live inside the body subtree; the FE does not render
  # children of the other scaffold nodes.
  def protect_content_placement!(graph)
    body_widget = page_layout_service::BODY_WIDGET
    body_id = graph.keys.find { |id| resolved_name(graph[id]) == body_widget }
    if body_id.nil?
      raise PatchError, "The stored layout is missing its #{body_widget} node; " \
                        'this needs fixing outside this tool.'
    end

    inside = ContentBuilder::Craftjs::Query.subtree_ids(graph, body_id)
    outside = patch_nodes.keys.reject { |id| inside.include?(id) || page_layout_service.scaffold?(graph[id]) }
    return if outside.none?

    raise PatchError, "nodes #{outside.join(', ')}: content must live inside the page body — " \
                      "the parent chain must reach #{body_id} (#{body_widget}). The rest of " \
                      'the page is fixed scaffold.'
  end
end
