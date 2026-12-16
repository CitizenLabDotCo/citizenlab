# frozen_string_literal: true

module ContentBuilder
  module Craftjs
    # Widget conventions for the folder description builder: the widgets its editor resolves,
    # shared ones reused from WidgetSpecs::SPECS, plus the themed widgets (ThemedWidgetSpecs) and
    # the two folder-only widgets. Kept in its own module so WidgetSpecs stays within length
    # limits. The LLM-facing docs for these widgets live in McpServer::FolderWidgets; a spec there
    # keeps the two in sync.
    module FolderWidgetSpecs
      SHARED_WIDGETS = %w[
        Box Container TwoColumn ThreeColumn TextMultiloc ImageMultiloc IframeMultiloc
        FileAttachment PageLink AboutBox AccordionMultiloc WhiteSpace InfoWithAccordions
        ImageTextCards ButtonMultiloc Published Spotlight Selection RichTextMultiloc
        HtmlBlockMultiloc
      ].freeze

      # Both render from the folder named by props.folderId; nothing else is worth validating.
      ONLY_SPECS = {
        'FolderTitle' => {},
        'FolderFiles' => {}
      }.freeze

      SPECS = WidgetSpecs::SPECS.slice(*SHARED_WIDGETS).merge(ThemedWidgetSpecs::SPECS, ONLY_SPECS).freeze
    end
  end
end
