# frozen_string_literal: true

module Analytics
  module WebApi
    module V1
      # Named statistics queries (QueryRepository), for the admin dashboard, report
      # widgets and themed widgets. Published reports read their frozen copies through
      # ReportBuilder::WebApi::V1::GraphDataUnitsController#published.
      class GraphDataUnitsController < ::ApplicationController
        skip_before_action :authenticate_user, only: :public
        before_action(only: :public) { require_feature!('themed_widgets') }

        def live
          props = QueryRepository.normalize_props(params[:props]&.permit! || {})
          authorize props, policy_class: LiveGraphDataUnitPolicy
          results = QueryRepository.new(current_user).data_by_graph(params[:resolved_name], props)
          render_results(results)
        end

        # Queries any visitor may read (QueryRepository::PUBLIC_RESOLVED_NAMES). Apart from
        # #live, so the staff queries stay closed to visitors.
        def public
          resolved_name = params[:resolved_name]
          raise Pundit::NotAuthorizedError unless QueryRepository::PUBLIC_RESOLVED_NAMES.include?(resolved_name)

          props = public_props
          scope_types = QueryRepository::GRAPH_RESOLVED_NAMES_CLASSES[resolved_name]::SCOPE_TYPES
          raise ApiError.new(:inclusion, field: :scope_type) unless scope_types.include?(props[:scope_type])

          authorize({ resolved_name: resolved_name, props: props }, policy_class: PublicGraphDataUnitPolicy)
          # No user: the answer is the same for everyone.
          render_results(QueryRepository.new(nil).data_by_graph(resolved_name, props))
        end

        private

        # Anyone can call #public, so props that are not a hash are read as none.
        def public_props
          props = params[:props]
          QueryRepository.normalize_props(props.is_a?(ActionController::Parameters) ? props.permit! : {})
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
