# frozen_string_literal: true

module MultiTenancy
  module Templates
    module Serializers
      class FormLogicFieldRule < Base
        ref_attributes %i[form field]
        attributes %i[action match]
      end
    end
  end
end
