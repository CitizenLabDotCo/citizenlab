# frozen_string_literal: true

module AdminApi
  # The areas of the platform as `/admin_api/v2` gives them to Compass, in the order of the platform.
  class AreaList
    def to_h
      { areas: Area.order(:ordering, :id).map { { id: _1.id, title_multiloc: _1.title_multiloc, ordering: _1.ordering } } }
    end
  end
end
