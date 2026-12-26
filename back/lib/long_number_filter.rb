# frozen_string_literal: true

# Hides long numbers, such as identification numbers, in texts that are logged or reported.
module LongNumberFilter
  FILTERED = '[Filtered]'

  IP_ADDRESS = /\d{1,3}(?:\.\d{1,3}){3}(?![\d-]|\.\d)/
  DATE = /\d{4}-\d{2}-\d{2}(?![\d-])/
  # 8 or more digits, also with separators, that are not a part of a word or a UUID.
  # IP addresses and dates are kept, because they help to find the cause of an error.
  LONG_NUMBER = /(?<![\w-])(?<!\d\.)(?!#{IP_ADDRESS}|#{DATE})\d[\d.-]{6,}\d(?![\w-])/

  # Returns a copy of +value+. Also filters the values of hashes and arrays.
  def self.filter(value)
    case value
    when String then value.gsub(LONG_NUMBER, FILTERED)
    when Hash then value.transform_values { |v| filter(v) }
    when Array then value.map { |v| filter(v) }
    else value
    end
  end
end
