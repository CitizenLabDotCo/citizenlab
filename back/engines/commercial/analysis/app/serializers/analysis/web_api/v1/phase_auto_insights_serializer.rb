# frozen_string_literal: true

# The auto-insights of a phase (see PhaseAutoInsightsService). Findings are
# left out with too few participants.
class Analysis::WebApi::V1::PhaseAutoInsightsSerializer < WebApi::V1::BaseSerializer
  attribute :participants_count do |_phase, params|
    params[:service].participants_count
  end

  attribute :enough_participants do |_phase, params|
    params[:service].enough_participants?
  end

  attribute :tags_count do |_phase, params|
    params[:service].tags.size
  end

  attribute :units do |_phase, params|
    params[:service].units
  end

  attribute :custom_fields do |_phase, params|
    params[:service].custom_fields.map { |custom_field| { id: custom_field.id, title_multiloc: custom_field.title_multiloc } }
  end

  attribute :findings do |_phase, params|
    generator = Analysis::HeatmapCellStatementGenerator.new
    params[:findings].map do |cell|
      {
        unit: cell.unit,
        count: cell.count,
        lift: cell.lift.to_f,
        p_value: cell.p_value.to_f,
        idea_ids: cell.idea_ids,
        tag: { id: cell.row.id, title_multiloc: cell.row.title_multiloc },
        bin: { id: cell.column.id, answer_multiloc: generator.answer_multiloc(cell.column) },
        custom_field: { id: cell.column.custom_field.id, title_multiloc: cell.column.custom_field.title_multiloc }
      }
    end
  end
end
