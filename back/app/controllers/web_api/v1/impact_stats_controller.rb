# frozen_string_literal: true

# The Impact stats figures, which any visitor's browser asks for: the Impact stats widget
# and the variables in HTML blocks show them. See ImpactStatsService for what is counted,
# which scopes a visitor may ask for, and how long an answer is kept. A scope that is not
# found gets 404.
#
# Gated by impact_stats alone, not by the features that place the figures on a page, so
# content already placed keeps its figures when one of those is switched off.
class WebApi::V1::ImpactStatsController < ApplicationController
  skip_before_action :authenticate_user
  before_action { require_feature!('impact_stats') }

  def show
    authorize :impact_stats, :show?

    scope_type = params[:scope_type]
    raise ApiError.new(:inclusion, field: :scope_type) unless ImpactStatsService::SCOPE_TYPES.include?(scope_type)

    answer = ImpactStatsService.new.answer(
      scope_type: scope_type,
      scope_id: params[:scope_id],
      include_unlisted: params[:include_unlisted] == 'true'
    )
    render json: raw_json(answer[:figures].merge(answer.slice(:calculated_at, :refreshing)), type: 'impact_stats')
  end
end
