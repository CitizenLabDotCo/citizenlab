# frozen_string_literal: true

module ContentBuilder
  module Craftjs
    # Widget conventions for the themed widgets. Every public builder resolves all of
    # them, so WidgetSpecs and HomepageWidgetSpecs both merge these in.
    module ThemedWidgetSpecs
      COLOR_SCHEMES = %w[light soft dark accent].freeze

      # Only top-level props are checked. A widget checks each item of its lists itself.
      SPECS = {
        'ThemedDivider' => {},
        'ThemedImpactStats' => {
          'multilocs' => %w[eyebrowMultiloc titleMultiloc titleHighlightMultiloc footnoteMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        },
        'ThemedYouSaidWeDid' => {
          'multilocs' => %w[titleMultiloc titleHighlightMultiloc responseLabelMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        },
        'ThemedHowItWorks' => {
          'multilocs' => %w[eyebrowMultiloc titleMultiloc titleHighlightMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        },
        'ThemedFaq' => {
          'multilocs' => %w[eyebrowMultiloc titleMultiloc titleHighlightMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        },
        'ThemedStoryOfTheMonth' => {
          'multilocs' => %w[eyebrowMultiloc quoteMultiloc whoMultiloc changeLabelMultiloc changeMultiloc linkLabelMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        },
        'ThemedWaysToParticipate' => {
          'multilocs' => %w[eyebrowMultiloc titleMultiloc titleHighlightMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        },
        'ThemedCityAmbitions' => {
          'multilocs' => %w[eyebrowMultiloc titleMultiloc titleHighlightMultiloc introMultiloc footnoteMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        },
        'ThemedLeaderLetter' => {
          'multilocs' => %w[alt captionMultiloc eyebrowMultiloc letterMultiloc secondParagraphMultiloc nameMultiloc roleMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        },
        'ThemedLeaderPortrait' => {
          'multilocs' => %w[alt captionMultiloc eyebrowMultiloc quoteMultiloc nameMultiloc roleMultiloc paragraphMultiloc linkLabelMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        },
        'ThemedClosingSoon' => {
          'multilocs' => %w[labelMultiloc textMultiloc buttonLabelMultiloc],
          'enums' => { 'colorScheme' => COLOR_SCHEMES }
        }
      }.freeze
    end
  end
end
