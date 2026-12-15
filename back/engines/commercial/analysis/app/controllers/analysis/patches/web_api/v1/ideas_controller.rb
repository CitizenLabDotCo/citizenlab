# frozen_string_literal: true

module Analysis
  module Patches
    module WebApi
      module V1
        module IdeasController
          # Auto tags are staff data, as assignees are.
          def filter_count_facets
            facets = super
            facets += [[::Analysis::Facets::AutoTag.new, :auto_tags]] if moderates_ideas_without_filter?(:auto_tags)
            facets + author_custom_field_facets
          end

          private

          # Demographics are personal data, so they are only counted for a user
          # who moderates every idea they are counted on.
          def author_custom_field_facets
            ::CustomField.registration.enabled.where(code: %w[gender domicile]).filter_map do |field|
              filter_path = "author_custom_#{field.id}"
              next if !moderates_ideas_without_filter?(filter_path)

              [::Analysis::Facets::AuthorCustomFieldAnswer.new(field), filter_path]
            end
          end
        end
      end
    end
  end
end
