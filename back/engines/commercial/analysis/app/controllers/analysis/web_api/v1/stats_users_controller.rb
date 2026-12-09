# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      class StatsUsersController < ApplicationController
        include FilterParamsExtraction

        skip_after_action :verify_policy_scoped # The analysis is authorized instead.
        before_action :set_analysis

        def authors_by_age
          age_stats = UserCustomFields::AgeStats.calculate(find_users)

          render json: raw_json({
            unknown_age_count: age_stats.unknown_age_count,
            series: {
              user_counts: age_stats.binned_counts,
              bins: age_stats.bins
            }
          })
        end

        def authors_by_domicile
          domicile_field = CustomField.registration.find_by!(code: 'domicile')

          users_count_by_option_id = UserCustomFields::FieldValueCounter.counts_by_field_option(
            find_users, domicile_field, by: :option_id
          )
          render json: raw_json({
            series: { users: users_count_by_option_id }
          })
        end

        private

        def set_analysis
          @analysis = Analysis.find(params[:analysis_id])
          authorize(@analysis, :show?)
        end

        def find_users
          inputs = InputsFinder.new(@analysis, filters(params)).execute
          users = User.where(id: inputs.select(:author_id))
          users = users.normal_user if StatisticsRoleExclusion.new.exclude_admins_and_moderators?
          users
        end
      end
    end
  end
end
