module Export
  module Xlsx
    class InvalidSheetnameError < StandardError
      def initialize(sheetname, sanitized_sheetname)
        super("sheet name '#{sheetname}' (sanitized as '#{sanitized_sheetname}') is invalid")
      end
    end

    class Utils
      include HtmlToPlainText

      def initialize
        @column_name_counts = {}
      end

      def escape_formula(text)
        return text unless text.is_a?(String)

        # After https://docs.servicenow.com/bundle/orlando-platform-administration/page/administer/security/reference/escape-excel-formula.html and http://rorsecurity.info/portfolio/excel-injection-via-rails-downloads
        if '=+-@'.include?(text.first) && !text.empty?
          "'#{text}"
        else
          text
        end
      end

      # Sanitize sheet names to comply with Excel naming restrictions.
      # See: https://support.microsoft.com/en-us/office/rename-a-worksheet-3f1f7148-ee83-404d-8ef0-9ff99fbad1f9
      def sanitize_sheetname(sheetname)
        sanitized_name = normalize_sheetname(sheetname)

        if reserved_sheetname?(sanitized_name)
          raise InvalidSheetnameError.new(sheetname, sanitized_name)
        end

        sanitized_name
      end

      # Applies the naming rules without rejecting empty or reserved names, so
      # callers can number those instead. Apostrophes are stripped again after
      # truncating, as the cut can leave one at the end; normalizing a name
      # twice then gives the same result.
      def normalize_sheetname(sheetname)
        invalid_chars = '?*:[]/\\'
        name = strip_char(sheetname.tr(invalid_chars, ''), "'")
        strip_char(name[0..30], "'")
      end

      def reserved_sheetname?(sheetname)
        sheetname.empty? || sheetname == 'History'
      end

      # `HtmlToPlainText#convert_to_text` starts with `txt = html` and then rewrites it with
      # `gsub!`, so it edits the very string it is handed. Callers read that string off a record
      # - `MultilocService#t` returns the string held in the multiloc itself - so without a copy
      # the record is rewritten in memory, and the next save of it persists plain text.
      def convert_to_text(html, *)
        super(html.dup, *)
      end

      def convert_to_text_long_lines(html)
        convert_to_text(html).tr("\n", ' ')
      end

      def add_hyperlinks(sheet, hyperlink_indexes)
        sheet.rows.drop(1).each do |row|
          row.cells.each_with_index do |cell, idx|
            next unless hyperlink_indexes.include? idx

            sheet.add_hyperlink location: cell.value, ref: cell
          end
        end
      end

      # Add __[0-9] suffix to duplicate column names to allow serialization of XLSX to a hash array.
      def add_duplicate_column_name_suffix(column_name)
        return column_name unless column_name.is_a? String

        @column_name_counts[column_name] ||= 0
        @column_name_counts[column_name] += 1
        column_name + (@column_name_counts[column_name] > 1 ? "__#{@column_name_counts[column_name]}" : '')
      end

      # Remove the suffix added by add_duplicate_column_name_suffix.
      def remove_duplicate_column_name_suffix(column_name)
        return column_name unless column_name.is_a? String

        column_name.gsub(/__[0-9]*$/, '')
      end

      def multiloc_with_fallback_locale(record, attribute_name)
        attribute = record.send(attribute_name)
        multiloc_service = MultilocService.new app_configuration: AppConfiguration.instance
        value = multiloc_service.t(attribute)

        if value.blank? && attribute&.values
          value = attribute.values.compact_blank.first || ''
        end

        Export::Xlsx::Utils.new.convert_to_text_long_lines(value)
      end

      private

      # Return a copy of the string with the leading and trailing +char+ removed.
      # @param [String] string
      # @param [String] char a single character
      def strip_char(string, char)
        string.gsub(/^#{char}+|#{char}+$/, '')
      end
    end
  end
end
