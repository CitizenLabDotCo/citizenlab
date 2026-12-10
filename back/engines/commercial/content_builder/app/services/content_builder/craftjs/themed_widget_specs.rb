# frozen_string_literal: true

module ContentBuilder
  module Craftjs
    # Widget conventions for the themed widgets. Every public builder resolves all of
    # them, so WidgetSpecs and HomepageWidgetSpecs both merge these in.
    module ThemedWidgetSpecs
      SPECS = {
        'ThemedDivider' => {},
        'ThemedImpactStats' => {
          'multilocs' => %w[eyebrowMultiloc titleMultiloc titleHighlightMultiloc footnoteMultiloc],
          'enums' => {
            'scopeType' => %w[platform project folder space],
            'colorScheme' => %w[light soft dark accent]
          }
        }
      }.freeze
    end
  end
end
