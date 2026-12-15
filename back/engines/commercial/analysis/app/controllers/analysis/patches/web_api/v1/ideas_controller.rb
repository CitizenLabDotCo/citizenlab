# frozen_string_literal: true

module Analysis
  module Patches
    module WebApi
      module V1
        module IdeasController
          # Auto tags are staff data, as assignees are.
          def filter_count_facets
            return super if !moderates_ideas_without_filter?(:auto_tags)

            super + [[::Analysis::Facets::AutoTag.new, :auto_tags]]
          end
        end
      end
    end
  end
end
