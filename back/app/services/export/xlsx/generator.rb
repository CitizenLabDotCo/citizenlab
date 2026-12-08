module Export
  module Xlsx
    class Generator
      private

      def add_suffix_to_duplicate_titles(collection)
        objects_to_titles = collection.to_h { |obj| [obj.id, multiloc_service.t(obj.title_multiloc)] }
        titles = objects_to_titles.values
        duplicated_titles = titles.select { |title| titles.count(title) > 1 }.uniq

        duplicated_titles.each do |title|
          suffix = 1

          objects_to_titles.each do |k, v|
            next unless v == title

            objects_to_titles[k] = "#{title} (#{suffix})"
            suffix += 1
          end
        end

        objects_to_titles
      end

      # Sheet names must be unique (ignoring case) and at most 31 characters
      # after sanitizing, so duplicates are found on the sanitized names and
      # the suffix is kept within the limit. Names Excel doesn't accept
      # ("History", or nothing left after sanitizing) are numbered too. A
      # numbered name can itself clash with another title (one already ending
      # in " (1)", or a long title truncated to the same prefix), so numbering
      # skips taken names.
      def unique_sheet_names(collection)
        names = collection.to_h { |obj| [obj.id, utils.normalize_sheetname(multiloc_service.t(obj.title_multiloc))] }
        duplicated = names.values.map(&:downcase).tally.select { |_, count| count > 1 }.keys
        numbered = duplicated + names.values.select { |name| utils.reserved_sheetname?(name) }.map(&:downcase)
        taken = names.values.to_set(&:downcase) - numbered
        counters = Hash.new(0)

        names.transform_values do |name|
          next name unless numbered.include?(name.downcase)

          loop do
            suffix = " (#{counters[name.downcase] += 1})"
            # Normalized again, as cutting the name can expose characters
            # that sanitizing removes when the sheet is written.
            numbered_name = utils.normalize_sheetname("#{name[0, 31 - suffix.length]}#{suffix}".lstrip)
            break numbered_name if taken.add?(numbered_name.downcase)
          end
        end
      end

      def utils
        @utils ||= Utils.new
      end

      def multiloc_service
        @multiloc_service ||= MultilocService.new
      end

      def xlsx_service
        @xlsx_service ||= XlsxService.new
      end
    end
  end
end
