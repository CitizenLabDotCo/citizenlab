# frozen_string_literal: true

module AdminApi
  # A read or change of `/admin_api/v2` that the platform refuses: the code goes into the error answer, the details (by
  # question, for example) beside it.
  class Refused < StandardError
    attr_reader :code, :details

    def initialize(code, details = nil)
      @code = code
      @details = details
      super(code)
    end
  end
end
