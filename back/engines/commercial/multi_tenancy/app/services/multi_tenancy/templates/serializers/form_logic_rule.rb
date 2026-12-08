# frozen_string_literal: true

module MultiTenancy
  module Templates
    module Serializers
      class FormLogicRule < Base
        ref_attributes %i[form jump_from_page field target_page]
        attributes %i[action position match target_end]
      end
    end
  end
end
