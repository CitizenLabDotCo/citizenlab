module Export
  module Xlsx
    class InputsGenerator < Generator
      # Stands in for a phase when naming the sheet of inputs without one.
      NoPhase = Struct.new(:title_multiloc, keyword_init: true) do
        def id = :no_phase
      end
      private_constant :NoPhase

      def generate_inputs_for_phase(phase_id, redacted_field_keys: [])
        phase = eager_load_phase(phase_id)
        create_stream do |workbook|
          generate_phase_sheet(workbook, phase, redacted_field_keys: redacted_field_keys)
        end
      end

      # idea_ids limits each sheet to those inputs (a selection made in the
      # project's input manager); the sheets keep the same columns.
      def generate_inputs_for_project(project_id, idea_ids: nil)
        project = eager_load_project(project_id)
        create_stream do |workbook|
          generate_for_timeline_project(workbook, project, idea_ids: idea_ids)
        end
      end

      def generate_for_input(input)
        create_stream do |workbook|
          generate_input_sheet(workbook, input)
        end
      end

      private

      def eager_load_phase(phase_id)
        Phase.where(
          id: phase_id
        ).includes(
          :ideas_phases,
          project: { custom_form: { custom_fields: :options } },
          custom_form: { custom_fields: :options }
        ).first
      end

      def eager_load_project(project_id)
        Project.where(
          id: project_id
        ).includes(
          custom_form: { custom_fields: :options },
          phases: [:project, { custom_form: { custom_fields: :options } }]
        ).first
      end

      def eager_load_inputs(inputs)
        inputs.includes(*Export::InputReportFields::EAGER_LOADS).order(:created_at)
      end

      # Inputs that are in none of the exported phases (e.g. after their phase
      # was deleted) get a sheet of their own, so none go missing.
      def generate_for_timeline_project(workbook, project, idea_ids: nil)
        phases = project.phases.select { |phase| phase.pmethod.supports_exports? }
        unphased = unphased_inputs(project, phases, idea_ids)
        no_phase = NoPhase.new(title_multiloc: { I18n.locale.to_s => I18n.t('xlsx_export.no_phase_sheet') })
        sheet_names = unique_sheet_names(unphased.exists? ? [*phases, no_phase] : phases)

        phases.each do |phase|
          generate_phase_sheet(workbook, phase, idea_ids: idea_ids, sheet_name: sheet_names[phase.id])
        end
        generate_unphased_sheet(workbook, unphased, sheet_names[no_phase.id]) if sheet_names.key?(no_phase.id)
      end

      def unphased_inputs(project, phases, idea_ids)
        phased_ids = IdeasPhase.where(phase_id: phases.map(&:id)).select(:idea_id)
        inputs = project.ideas.submitted_or_published.where.not(id: phased_ids)
        idea_ids ? inputs.where(id: idea_ids) : inputs
      end

      # Without a phase there is no form to build columns from, so these
      # inputs get the columns of the platform-wide ideas export.
      def generate_unphased_sheet(workbook, inputs, sheet_name)
        inputs = inputs.includes(:project, :idea_status, :input_topics, :idea_files, :attached_files, author: :custom_field_answers).order(:created_at).to_a
        columns = xlsx_service.generate_idea_xlsx_columns(inputs, view_private_attributes: true)
        columns.concat xlsx_service.participation_location_columns_for(inputs, &:project_id)
        columns.concat xlsx_service.participation_device_columns_for(inputs, &:project_id)
        xlsx_service.generate_sheet(workbook, sheet_name, columns, inputs)
      end

      def generate_phase_sheet(workbook, phase, redacted_field_keys: [], idea_ids: nil, sheet_name: nil)
        inputs = phase.inputs_for_export
        inputs = inputs.where(id: idea_ids) if idea_ids
        tracking_includes = ParticipationTrackingService.export_includes(phase.project)
        inputs = inputs.includes(*tracking_includes) if tracking_includes.any?
        generate_sheet(workbook, eager_load_inputs(inputs), phase, redacted_field_keys: redacted_field_keys, sheet_name: sheet_name)
      end

      # The participant's own download: what we recorded about them is for
      # managers' exports only, and it leaves out the internal tags and the auto tags.
      def generate_input_sheet(workbook, input)
        manual_topic_ids = input.ideas_input_topics.where(auto_tagging_method: nil).select(:input_topic_id)
        ActiveRecord::Associations::Preloader.new(
          records: [input], associations: :input_topics, scope: InputTopic.publicly_visible.where(id: manual_topic_ids)
        ).call

        generate_sheet(workbook, [input], input.creation_phase, redacted_field_keys: ParticipationLocation::EXPORT_COLUMNS.keys + ParticipationDevice::EXPORT_COLUMNS.keys)
      end

      def generate_sheet(workbook, inputs, phase, redacted_field_keys: [], sheet_name: nil)
        sheet_generator = InputSheetGenerator.new(inputs, phase, redacted_field_keys: redacted_field_keys)
        sheet_generator.generate_sheet(workbook, sheet_name || multiloc_service.t(phase.title_multiloc))
      end

      def create_stream
        package = Axlsx::Package.new
        yield package.workbook
        package.to_stream
      end
    end
  end
end

Export::Xlsx::InputsGenerator.prepend(BulkImportIdeas::Patches::InputsGenerator)
