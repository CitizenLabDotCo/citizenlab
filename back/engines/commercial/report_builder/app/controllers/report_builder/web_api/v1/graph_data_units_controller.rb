# frozen_string_literal: true

module ReportBuilder
  module WebApi
    module V1
      # The data a published report froze for each of its graphs (ReportPublisher). Live
      # data comes from Analytics::WebApi::V1::GraphDataUnitsController.
      class GraphDataUnitsController < ApplicationController
        skip_before_action :authenticate_user, only: :published

        def published
          data_unit = PublishedGraphDataUnit.find_by!(report_id: params[:report_id], graph_id: params[:graph_id])
          authorize data_unit, policy_class: PublishedGraphDataUnitPolicy
          render_results(data_unit.data)
        end

        private

        def render_results(results)
          render json: {
            data: {
              type: 'report_builder_data_units',
              attributes: results
            }
          }
        end
      end
    end
  end
end
