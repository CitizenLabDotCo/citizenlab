# frozen_string_literal: true

module MultiTenancy
  module Templates
    module Serializers
      class FormLogicNextPage < Base
        ref_attributes %i[form page target_page]
        attributes %i[target_end]
      end
    end
  end
end
