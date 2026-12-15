# frozen_string_literal: true

module InputTypeStrategy
  class MatrixLinearScale < Base
    def supports_linear_scale?
      true
    end

    def supports_matrix_statements?
      true
    end

    def supports_logic?
      true
    end

    # A condition on a matrix is on one of its statements, whose answer is a scale value. The
    # whole matrix can't be a condition.
    def logic_operators
      %w[eq one_of none_of gt gte lt lte present absent]
    end
  end
end
