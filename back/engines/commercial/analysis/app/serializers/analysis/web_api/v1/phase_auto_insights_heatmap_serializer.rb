# frozen_string_literal: true

# The auto tags of a phase compared by one demographic question (see
# PhaseAutoInsightsService#heatmap): tags as rows, answers as columns.
class Analysis::WebApi::V1::PhaseAutoInsightsHeatmapSerializer < WebApi::V1::BaseSerializer
  attribute :unit do |_phase, params|
    params[:unit]
  end

  attribute :custom_field do |_phase, params|
    { id: params[:custom_field].id, title_multiloc: params[:custom_field].title_multiloc }
  end

  attribute :tags do |_phase, params|
    params[:tags].map { |tag| { id: tag.id, title_multiloc: tag.title_multiloc } }
  end

  attribute :bins do |_phase, params|
    generator = Analysis::HeatmapCellStatementGenerator.new
    params[:bins].map { |bin| { id: bin.id, answer_multiloc: generator.answer_multiloc(bin) } }
  end

  attribute :cells do |_phase, params|
    params[:cells].map do |cell|
      {
        tag_id: cell.row.id,
        bin_id: cell.column.id,
        count: cell.count,
        lift: cell.lift.to_f,
        p_value: cell.p_value.to_f,
        idea_ids: cell.idea_ids
      }
    end
  end
end
