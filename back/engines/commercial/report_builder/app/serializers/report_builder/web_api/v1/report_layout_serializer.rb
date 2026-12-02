# frozen_string_literal: true

module ReportBuilder
  module WebApi
    module V1
      # A report's layout, which unlike other layouts holds stored answers for the
      # queries its charts draw.
      class ReportLayoutSerializer < ContentBuilder::WebApi::V1::LayoutSerializer
        # The parent's type, which this only adds an attribute to: a subclass would
        # otherwise be announced as a different resource than the one it serves.
        set_type :content_builder_layout

        # When those answers were last run, which is the date the report's numbers
        # are from. Null until a chart has been asked anything.
        attribute :data_refreshed_at do |layout|
          layout.query_snapshots.maximum(:executed_at)
        end
      end
    end
  end
end
