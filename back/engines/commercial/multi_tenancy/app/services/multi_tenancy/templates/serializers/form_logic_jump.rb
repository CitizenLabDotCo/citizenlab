# frozen_string_literal: true

module MultiTenancy
  module Templates
    module Serializers
      class FormLogicJump < Base
        ref_attributes %i[form page target_page]
        attributes %i[position match target_end]
      end
    end
  end
end
