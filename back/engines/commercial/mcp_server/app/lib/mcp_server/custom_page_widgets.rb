# frozen_string_literal: true

# LLM-facing documentation for custom page layout widgets, mirroring McpServer::LayoutWidgets
# (project pages) and McpServer::HomepageWidgets. Widgets shared with those pages reuse their
# docs; only the custom page widgets, and the shared ones that behave differently here, are
# documented in DOCS. The machine-readable rules are ContentBuilder::Craftjs::WidgetSpecs::
# CUSTOM_PAGE_SPECS; a spec asserts docs and rules cannot drift.
class McpServer::CustomPageWidgets
  BODY_WIDGET = ContentBuilder::CustomPageLayoutService::BODY_WIDGET

  # WidgetSpecs widgets not advertised as insertable: structural containers, presets, the
  # legacy node type and the page scaffold.
  UNDOCUMENTED_WIDGETS = (
    %w[Container Box ImageTextCards InfoWithAccordions RichTextMultiloc] +
    ContentBuilder::CustomPageLayoutService::SCAFFOLD_WIDGETS
  ).freeze

  DOCS = {
    'CustomPageTitle' => <<~DOC,
      CustomPageTitle — the page title, rendered from the page record. props: {"showTitle":true|false}
        Every page has exactly one. Move it or hide it with showTitle, but never delete it or add
        another. Its text is the page's title, which is changed in the admin, not in the layout.
    DOC
    'CustomPageBanner' => <<~DOC,
      CustomPageBanner — a header banner with an image, a heading and an optional button.
        props: {"layout":"full_width_banner_layout"|"two_column_layout"|"two_row_layout"|"fixed_ratio_layout",
        "headerMultiloc":{"<locale>":"heading"},"subheaderMultiloc":{"<locale>":"text"},
        "overlayColor":"#hex"|null,"overlayOpacity":0-100|null,"ctaType":"customized_button"|"no_button",
        "ctaTextMultiloc":{"<locale>":"button label"},"ctaUrl":"https://..."|null,"image":{"imageUrl":"<public url>"}}
        Image: new = pass image.imageUrl (public URL); existing = keep image.dataCode exactly as returned.
        When a banner shows the heading, set the CustomPageTitle's showTitle to false.
    DOC
    'CallToAction' => <<~DOC,
      CallToAction — a band with a heading, text and up to two buttons.
        props: {"title":{"<locale>":"heading"},"description":{"<locale>":"text"},
        "primaryButtonText":{"<locale>":"label"},"primaryButtonLink":"https://...",
        "secondaryButtonText":{"<locale>":"label"},"secondaryButtonLink":"https://..."}
        A button without text is not shown.
    DOC
    'ProjectsByFilter' => <<~DOC,
      ProjectsByFilter — the projects tagged with chosen tags, areas or spaces.
        props: {"filterType":"global_topics"|"areas"|"spaces","ids":["<id>", ...],"titleMultiloc":{"<locale>":"heading"}}
        Get the ids from list_global_topics, list_areas or list_spaces, matching filterType.
        Renders nothing unless the 'advanced_custom_pages' feature is on.
    DOC
    'EventsList' => <<~DOC,
      EventsList — a list of events.
        props: {"source":"all"|"global_topics"|"areas"|"spaces"|"currentProject","ids":["<id>", ...],
        "titleMultiloc":{"<locale>":"heading"},"timeFilters":["upcoming","past"],"limit":3|"all",
        "projectPublicationStatuses":["published","archived"],"showEmptyMessage":true}
        "all" lists every project's events; "global_topics", "areas" and "spaces" list the events
        of the projects with the given tags, areas or spaces (ids from list_global_topics,
        list_areas, list_spaces). "currentProject" is only for a project's page, where a new
        EventsList without a source shows that project's events; on any other page it is refused.
        An edit that leaves out the source keeps the stored one.
    DOC
    'FinishedOrArchived' => <<~DOC,
      FinishedOrArchived — finished or archived projects. Renders automatically; no ids needed.
        props: {"titleMultiloc":{"<locale>":"heading"},"filterBy":"finished"|"archived"|"finished_and_archived"}
    DOC
    'VideoEmbed' => <<~DOC
      VideoEmbed — an embedded video. props: {"markup":"<iframe src=\\"https://www.youtube.com/embed/...\\" ...></iframe>"}
        markup is the embed code the video site gives (YouTube, Vimeo), not a plain url.
    DOC
  }.freeze

  # Widgets offered on a project's page only; the custom page toolbox shows them nowhere else.
  PROJECT_PAGE_ONLY_WIDGETS = %w[PageLink AboutBox InfoWithAccordions].freeze

  # Own docs over the homepage's and the project page's, so every widget an error can name has an
  # entry without re-authoring the shared ones.
  ALL_DOCS = McpServer::LayoutWidgets::DOCS
    .merge(McpServer::HomepageWidgets::DOCS, DOCS)
    .slice(*ContentBuilder::Craftjs::WidgetSpecs::CUSTOM_PAGE_SPECS.keys)
    .freeze

  FORMAT_RULES = <<~RULES
    # Custom page craftjs_json format

    The layout is a flat JSON object mapping node-id to node. Children hang off canvases via
    `nodes` (ordered) and named `linkedNodes` slots. Every node has exactly these keys:
    {"type":{"resolvedName":"<Widget>"},"isCanvas":false,"props":{...},"displayName":"<Widget>","custom":{...},"parent":"<parent-id>","hidden":false,"nodes":[],"linkedNodes":{}}

    ## Page scaffold (fixed — never add, move, delete or edit these nodes)

    ROOT (CustomPageRoot) → #{BODY_WIDGET}. The one change allowed is sending the
    #{BODY_WIDGET} node with an updated `nodes` array, to add, remove or reorder the page's
    top-level content; everything else about it must come back exactly as returned. Use
    delete_node_ids to remove content. Outline entries marked locked are the scaffold.

    ## Page content (yours to arrange)

    - ALL content lives inside the #{BODY_WIDGET} node, including the CustomPageTitle (one per
      page, never deleted) and any CustomPageBanner.
    - PageLink, AboutBox and InfoWithAccordions are for a project's page only.
    - The project and event lists, CallToAction and the other platform widgets need the
      'advanced_custom_pages' feature to be added; ones already on the page can be moved or deleted.
    - Copy the exact shape of existing nodes from get_custom_page_layout. For images: new image =
      pass props.image.imageUrl (a public URL); existing image = keep props.image.dataCode.
    - RichTextMultiloc is a legacy node type: edit it in place or delete it, never create one.
  RULES

  # Format rules plus docs for just the given widgets, to keep validation-error responses small.
  def self.reference_for(widget_names)
    [FORMAT_RULES, *ALL_DOCS.values_at(*widget_names.uniq).compact].join("\n")
  end
end
