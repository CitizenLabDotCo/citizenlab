# frozen_string_literal: true

module Analysis
  # The statistics of a heatmap cell: whether the combination of a row and a
  # column (a tag and an answer, say) is significant (chi-square test), and its
  # lift, how much it differs from the count expected from the rest of the
  # heatmap. Shared by the heatmaps of the AI analysis and of phase Insights.
  module HeatmapStatistics
    private

    def chi_square(table)
      # Sum over rows and columns
      row_sums = table.keys.group_by { |k| k[0] }.transform_values { |v| v.sum { |key| table[key] } }
      col_sums = table.keys.group_by { |k| k[1] }.transform_values { |v| v.sum { |key| table[key] } }
      total = table.values.sum

      chi2 = 0.0
      table.each do |(row, col), observed|
        expected = (row_sums[row] * col_sums[col]) / total.to_f

        # chi-square is not reliable if any of the expected frequencies are less
        # than 5 for a 2x2 contingency table
        if row_sums.size == 2 && col_sums.size == 2 && expected < 5
          return [0, 1]
        end

        chi2 += expected > 0 ? ((observed - expected)**2) / expected : 0
      end

      dof = (row_sums.size - 1) * (col_sums.size - 1)
      p_value = 1 - Distribution::ChiSquare.cdf(chi2, dof)
      [chi2, p_value]
    end

    # Sets the lift of each cell of one heatmap. A cell responds to `row`,
    # `column`, `count` and `lift=`.
    def add_lift!(cells)
      total = cells.sum(&:count)
      row_total = cells.group_by(&:row).transform_values { |v| v.sum(&:count) }
      col_total = cells.group_by(&:column).transform_values { |v| v.sum(&:count) }
      cells.each do |cell|
        cell.lift = if cell.count == 0
          0
        else
          expected = (row_total[cell.row] * col_total[cell.column]) / total.to_f
          cell.count / expected
        end
      end
    end
  end
end
