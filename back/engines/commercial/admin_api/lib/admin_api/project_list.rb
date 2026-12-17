# frozen_string_literal: true

module AdminApi
  # The projects of the platform as `/admin_api/v2` gives them to Compass: what a
  # participation plan holds (the phases, the events, the areas), the state of the
  # project and who may see it (`visible_to`, `listed`). A hidden project (the
  # Community Monitor) is left out. The newest first. With ids, only those
  # projects: an id that is not in the answer is a project that was deleted (or is
  # hidden). With search, only the projects with those words in a title.
  class ProjectList
    PER_PAGE = 100
    UUID = /\A\h{8}-\h{4}-\h{4}-\h{4}-\h{12}\z/
    SEARCH_LENGTH = 200

    def initialize(ids: nil, page: nil, search: nil)
      @ids = ids
      @page = page.presence || 1
      @search = search
    end

    def to_h
      raise Refused, 'invalid' unless valid?

      { projects: page_of_projects.map { project(_1) }, total: projects.count, page: @page.to_i, per_page: PER_PAGE }
    end

    private

    def valid?
      @page.to_s.match?(/\A[1-9]\d{0,5}\z/) &&
        (@ids.nil? || (@ids.is_a?(Array) && @ids.size <= PER_PAGE && @ids.all? { _1.is_a?(String) && UUID.match?(_1) })) &&
        (@search.nil? || (@search.is_a?(String) && @search.size <= SEARCH_LENGTH))
    end

    def projects
      scope = Project.not_hidden
      scope = scope.where(id: @ids) unless @ids.nil?
      @search.present? ? scope.search_by_title(@search) : scope
    end

    def page_of_projects
      # Newest first also with a search: Compass offers the projects to link, and a new one is the likely choice.
      projects.reorder(created_at: :desc, id: :desc).page(@page.to_i).per(PER_PAGE)
        .includes(:admin_publication, :phases, :events, :areas_projects)
    end

    def project(project)
      {
        id: project.id,
        title_multiloc: project.title_multiloc,
        publication_status: project.admin_publication&.publication_status,
        visible_to: project.visible_to,
        listed: project.listed,
        url: urls.model_to_url(project),
        include_all_areas: project.include_all_areas,
        area_ids: project.areas_projects.map(&:area_id),
        phases: project.phases.sort_by { [_1.start_at.to_s, _1.id] }.map { phase(_1) },
        events: project.events.sort_by { [_1.start_at.to_s, _1.id] }.map { event(_1) },
        updated_at: project.updated_at.iso8601
      }
    end

    # The first and the last day, as the platform shows them (`end_at` is the start of the day after).
    def phase(phase)
      {
        id: phase.id,
        title_multiloc: phase.title_multiloc,
        participation_method: phase.participation_method,
        placement_type: phase.placement_type,
        start_at: phase.start_date&.iso8601,
        end_at: phase.end_date&.iso8601
      }
    end

    # Times in the time zone of the platform, as the event page shows them. No address and no link: in person
    # and online say enough for a plan.
    def event(event)
      {
        id: event.id,
        title_multiloc: event.title_multiloc,
        start_at: event.start_at&.in_time_zone(zone)&.iso8601,
        end_at: event.end_at&.in_time_zone(zone)&.iso8601,
        in_person: event.address_1.present? || event.location_point.present?,
        online: event.online_link.present?
      }
    end

    def urls
      @urls ||= Frontend::UrlService.new
    end

    # A time zone that is not known falls back to the default one, so one setting cannot break the read.
    def zone
      @zone ||= ActiveSupport::TimeZone[AppConfiguration.instance.settings.dig('core', 'timezone').to_s] || Time.zone
    end
  end
end
