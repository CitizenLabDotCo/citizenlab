# frozen_string_literal: true

module ReportBuilder
  module Composition
    # The text a reader sees in a set of report nodes, without markup.
    module ReportText
      module_function

      PROSE_WIDGETS = %w[TextMultiloc KeyFigures Cover].freeze

      # @param nodes [Hash] node id => node.
      def texts(nodes)
        nodes.values.flat_map do |node|
          next [] unless node.is_a?(Hash) && node['type'].is_a?(Hash)
          next [] unless PROSE_WIDGETS.include?(node['type']['resolvedName'])

          strings(node['props']).map { |html| plain(html) }
        end
      end

      BLOCK_END = %r{</(?:p|h\d|li|blockquote|div)>|<br\s*/?>}i

      # One line per block, so a heading does not run into the sentence under it.
      def plain(html)
        lines = html.to_s.gsub(BLOCK_END, "\n").split("\n").map do |line|
          CGI.unescapeHTML(ActionController::Base.helpers.strip_tags(line)).squish
        end

        lines.compact_blank.join("\n")
      end

      def strings(value)
        case value
        when String then [value]
        when Hash then value.values.flat_map { |nested| strings(nested) }
        when Array then value.flat_map { |nested| strings(nested) }
        else []
        end
      end
    end
  end
end
