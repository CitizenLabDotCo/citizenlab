# frozen_string_literal: true

module MultiTenancy
  module Templates
    module Serializers
      class FormLogicConditionOption < Base
        ref_attributes %i[condition option]
      end
    end
  end
end
