# frozen_string_literal: true

module MultiTenancy
  module Templates
    module Serializers
      class FormLogicCondition < Base
        ref_attributes %i[jump field_rule source_field]
        attributes %i[position operator value]
      end
    end
  end
end
