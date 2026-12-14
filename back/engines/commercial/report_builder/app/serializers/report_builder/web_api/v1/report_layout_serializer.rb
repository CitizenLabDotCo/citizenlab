# frozen_string_literal: true

module ReportBuilder
  module WebApi
    module V1
      class ReportLayoutSerializer < ContentBuilder::WebApi::V1::LayoutSerializer
        set_type :content_builder_layout

        attribute :data_refreshed_at do |layout|
          layout.query_snapshots.maximum(:executed_at)
        end
      end
    end
  end
end
