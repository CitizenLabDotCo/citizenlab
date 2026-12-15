# frozen_string_literal: true

# LLM-facing documentation for folder description layout widgets, mirroring
# McpServer::CustomPageWidgets. Widgets shared with the other builders reuse their docs; only the
# folder widgets, and the shared ones that behave differently here, are documented in DOCS. The
# machine-readable rules are ContentBuilder::Craftjs::FolderWidgetSpecs::SPECS; a spec asserts
# docs and rules cannot drift.
class McpServer::FolderWidgets
  # The folder editor resolves these, so stored ones must still validate, but they show a
  # project's or a custom page's content and cannot be added to a folder.
  PROJECT_BOUND_WIDGETS = %w[AboutBox FileAttachment PageLink].freeze

  # FolderWidgetSpecs widgets not advertised as insertable: structural containers, presets, the
  # legacy node type and the project-bound widgets.
  UNDOCUMENTED_WIDGETS = (%w[Container Box ImageTextCards InfoWithAccordions RichTextMultiloc] + PROJECT_BOUND_WIDGETS).freeze

  DOCS = {
    'FolderTitle' => <<~DOC,
      FolderTitle — the folder's title, rendered from the folder record. props: {"folderId":"<this folder's id>"}
        Leave out folderId to get this folder's. Change the title itself with update_folder.
    DOC
    'FolderFiles' => <<~DOC,
      FolderFiles — the files attached to the folder. props: {"folderId":"<this folder's id>"}
        Leave out folderId to get this folder's. Attach files outside the layout.
    DOC
    'Published' => <<~DOC
      Published — the projects in this folder. props: {"folderId":"<this folder's id>","titleMultiloc":{"<locale>":"heading"}}
        Leave out folderId to get this folder's; any other folder's id is refused.
    DOC
  }.freeze

  ALL_DOCS = McpServer::LayoutWidgets::DOCS
    .merge(McpServer::HomepageWidgets::DOCS, DOCS)
    .slice(*ContentBuilder::Craftjs::FolderWidgetSpecs::SPECS.keys)
    .except(*UNDOCUMENTED_WIDGETS)
    .freeze

  FORMAT_RULES = <<~RULES
    # Folder page craftjs_json format

    The layout is a flat JSON object mapping node-id to node. Children hang off canvases via
    `nodes` (ordered) and named `linkedNodes` slots. Every node has exactly these keys:
    {"type":{"resolvedName":"<Widget>"},"isCanvas":false,"props":{...},"displayName":"<Widget>","custom":{...},"parent":"<parent-id>","hidden":false,"nodes":[],"linkedNodes":{}}

    ## Structure

    ROOT is a plain {"type":"div"} canvas whose `nodes` array is the top-level order. To add or
    reorder top-level content, send ROOT with its updated `nodes` array; never change anything
    else about ROOT. Use delete_node_ids to remove content.

    ## Content

    - FolderTitle, FolderFiles and Published show this folder; leave out their folderId.
    - AboutBox, FileAttachment and PageLink belong to project and custom pages and cannot be added.
    - Copy the exact shape of existing nodes from get_folder_layout. For images: new image =
      pass props.image.imageUrl (a public URL); existing image = keep props.image.dataCode.
    - RichTextMultiloc is a legacy node type: edit it in place or delete it, never create one.
  RULES

  # Format rules plus docs for just the given widgets, to keep validation-error responses small.
  def self.reference_for(widget_names)
    [FORMAT_RULES, *ALL_DOCS.values_at(*widget_names.uniq).compact].join("\n")
  end
end
