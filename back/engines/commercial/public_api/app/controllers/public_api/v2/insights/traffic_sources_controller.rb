# frozen_string_literal: true

module PublicApi
  class V2::Insights::TrafficSourcesController < PublicApiController
    # Daily rows for every project add up to a lot of pages, each of which runs the
    # whole query again, so 'day' needs a project_id.
    VALID_RESOLUTIONS = %w[all year month].freeze
    VALID_PROJECT_RESOLUTIONS = (VALID_RESOLUTIONS + %w[day]).freeze

    # The fields of each row. The Power BI files load these, so they are a public contract.
    COLUMNS = %w[project_id date_group referrer_type visits visitors].freeze

    def index
      resolution = params[:resolution] || 'month'
      valid_resolutions = params[:project_id] ? VALID_PROJECT_RESOLUTIONS : VALID_RESOLUTIONS

      unless valid_resolutions.include?(resolution)
        raise InvalidEnumParameterValueError.new('resolution', resolution, valid_resolutions)
      end

      exclude_admins_and_moderators = ActiveModel::Type::Boolean.new.cast(params[:exclude_admins_and_moderators]) || false

      service = ::Insights::VisitsService.new(
        params[:project_id],
        start_at: params[:start_at] || default_start_at(resolution),
        end_at: params[:end_at],
        exclude_admins_and_moderators:
      )

      rows = Kaminari
        .paginate_array(service.visits_by_project_and_referrer_type(resolution))
        .page(params[:page_number])
        .per(num_per_page)

      render json: { traffic_sources: rows, meta: meta_properties(rows) }
    end

    private

    def default_start_at(resolution)
      1.year.ago.to_date.to_s if resolution == 'day'
    end
  end
end
