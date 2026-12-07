# frozen_string_literal: true

module ReportBuilder
  module WebApi
    module V1
      class GraphDataUnitsController < ApplicationController
        skip_before_action :authenticate_user, only: %i[published public]
        before_action(only: :public) { require_feature!('themed_widgets') }

        def live
          props = Analytics::QueryRepository.normalize_props(params[:props]&.permit! || {})
          authorize props, policy_class: LiveGraphDataUnitPolicy
          results = Analytics::QueryRepository.new(current_user).data_by_graph(params[:resolved_name], props)
          render_results(results)
        end

        def published
          data_unit = PublishedGraphDataUnit.find_by!(report_id: params[:report_id], graph_id: params[:graph_id])
          authorize data_unit, policy_class: PublishedGraphDataUnitPolicy
          render_results(data_unit.data)
        end

        # Queries any visitor may read (Analytics::QueryRepository::PUBLIC_RESOLVED_NAMES). Apart from
        # #live, so the staff queries stay closed to visitors.
        def public
          resolved_name = params[:resolved_name]
          raise Pundit::NotAuthorizedError unless Analytics::QueryRepository::PUBLIC_RESOLVED_NAMES.include?(resolved_name)

          props = public_props
          scope_types = Analytics::QueryRepository::GRAPH_RESOLVED_NAMES_CLASSES[resolved_name]::SCOPE_TYPES
          raise ApiError.new(:inclusion, field: :scope_type) unless scope_types.include?(props[:scope_type])

          authorize({ resolved_name: resolved_name, props: props }, policy_class: PublicGraphDataUnitPolicy)
          # No user: the answer is the same for everyone.
          render_results(Analytics::QueryRepository.new(nil).data_by_graph(resolved_name, props))
        end

        private

        # Anyone can call #public, so props that are not a hash are read as none.
        def public_props
          props = params[:props]
          Analytics::QueryRepository.normalize_props(props.is_a?(ActionController::Parameters) ? props.permit! : {})
        end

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
