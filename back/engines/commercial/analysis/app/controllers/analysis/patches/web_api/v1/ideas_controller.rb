# frozen_string_literal: true

module Analysis
  module Patches
    module WebApi
      module V1
        module IdeasController
          # Auto tags are staff data, as assignees are, and demographics are
          # personal data: both are only counted for moderators.
          def filter_count_facets
            facets = super
            facets += [[::Analysis::Facets::AutoTag.new, :auto_tags]] if moderates_ideas_without_filter?(:auto_tags)
            facets + author_custom_field_facets
          end

          private

          # Demographics are personal data, so they are only counted for a user
          # who moderates every idea they are counted on.
          def author_custom_field_facets
            return [] if !moderates_ideas_without_author_filters?

            ::CustomField.registration.enabled.where(code: %w[gender domicile]).map do |field|
              [::Analysis::Facets::AuthorCustomFieldAnswer.new(field), "author_custom_#{field.id}"]
            end
          end

          # Every author filter keeps only the inputs the user moderates, so
          # with another field's author filter in the request the ideas a facet
          # is counted on would always look moderated. Check the ideas without
          # any author filter instead: they include every idea a facet counts.
          def moderates_ideas_without_author_filters?
            author_params = params.keys.grep(::Analysis::Extensions::IdeasFinder::AUTHOR_CUSTOM_PARAM)

            moderates_every_idea? do
              next filtered_ideas if author_params.empty?

              find_ideas(scope: policy_scope(::Idea), finder_params: params.except(*author_params))
            end
          end
        end
      end
    end
  end
end
