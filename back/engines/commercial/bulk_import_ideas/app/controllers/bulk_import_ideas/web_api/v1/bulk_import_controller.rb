# frozen_string_literal: true

module BulkImportIdeas
  class WebApi::V1::BulkImportController < ApplicationController
    skip_before_action :authenticate_user, only: %i[export_form]
    before_action :authorize_bulk_import_ideas, only: %i[bulk_create_async export_form draft_records approved_records approve_all delete_all]

    CONSTANTIZER = {
      'idea' => {
        serializer_class: ::WebApi::V1::IdeaSerializer,
        'xlsx' => {
          exporter_class: Exporters::IdeaXlsxFormExporter,
          parser_class: Parsers::IdeaXlsxFileParser
        },
        'html' => {
          exporter_class: Exporters::IdeaHtmlFormExporter,
          parser_class: nil # Not implemented for importing
        },
        'pdf' => {
          exporter_class: Exporters::IdeaPdfFormExporter,
          parser_class: Parsers::IdeaPdfFileParser
        }
      }
    }

    def bulk_create_async
      send_not_found unless supported_model? && supported_format?

      file = bulk_create_params[:file]
      files = file_parser_service.create_files(file)

      job = IdeaImportJob
        .with_tracking(owner: current_user)
        .perform_later(files, current_user, parser_locale, @phase, parser_personal_data_enabled, params[:format])

      sidefx.after_success current_user, @phase, params[:model], params[:format], [], []

      render json: ::WebApi::V1::BackgroundJobSerializer.new(
        QueJob.where(id: job.que_job.id),
        params: jsonapi_serializer_params
      ).serializable_hash
    rescue BulkImportIdeas::Error => e
      sidefx.after_failure current_user, @phase, params[:model], params[:format], e.key
      render json: { errors: { file: [{ error: e.key, **e.params }] } }, status: :unprocessable_entity
    end

    def export_form
      send_not_found and return unless supported_model? && supported_format?

      locale = export_locale
      personal_data_enabled = params[:personal_data] == 'true'
      include_logic = params[:include_logic] == 'true'

      service = form_exporter_service.new(@phase, locale, personal_data_enabled, include_logic:)
      file = service.export # This service is failing

      send_not_found and return unless file

      # If the export is HTML-based, we are not sending a binary file so need to render differently
      render html: file and return if service.format == 'html'

      send_data file, type: service.mime_type, filename: service.filename
    end

    def approve_all
      send_not_found unless supported_model?

      records = imported_draft_records
      approved = 0
      not_approved = 0
      side_fx_idea_service = SideFxIdeaService.new
      custom_form = @phase.pmethod.custom_form
      custom_fields_service = IdeaCustomFieldsService.new(custom_form)

      records.each do |record|
        # Validate required custom fields have values before approving
        if custom_fields_service.unanswered_required_fields_on_import(record).any?
          not_approved += 1
          next
        end

        # Built-in field validation is handled by model validations (which run when not draft)
        if record.update(publication_status: 'published')
          approved += 1
          side_fx_idea_service.after_import(record, current_user)
        else
          not_approved += 1
        end
      end

      render json: raw_json({ approved:, not_approved: })
    end

    def delete_all
      send_not_found unless supported_model?

      imported_draft_records.destroy_all

      head :ok
    end

    def draft_records
      send_not_found unless supported_model?

      render json: linked_json(
        paginate(imported_draft_records),
        serializer,
        include: %i[author idea_import],
        params: jsonapi_serializer_params
      )
    end

    def approved_records
      send_not_found unless supported_model?

      render json: linked_json(
        paginate(imported_approved_records),
        serializer,
        include: %i[author idea_import],
        params: jsonapi_serializer_params
      )
    end

    # Show the metadata of a single imported idea
    # NOTE: When other model types (eg comments) are supported, IdeaImport & IdeaImportFile will need to be made polymorphic
    def show_idea_import
      idea_import = IdeaImport.find(params[:id])
      authorize idea_import.idea

      render json: WebApi::V1::IdeaImportSerializer.new(
        idea_import,
        params: jsonapi_serializer_params
      ).serializable_hash
    end

    def show_idea_import_file
      idea_import_file = IdeaImportFile.find(params[:id])
      authorize idea_import_file.project

      send_data URI.open(idea_import_file.file_content_url).read, type: 'application/octet-stream'
    end

    private

    def bulk_create_params
      params
        .require(:import)
        .permit(%i[file locale personal_data pages_per_form])
    end

    def authorize_bulk_import_ideas
      @phase = Phase.find(params[:id])
      if @phase
        @project = @phase.project
        authorize @project
      else
        send_not_found
      end
    end

    def sidefx
      @sidefx ||= SideFxBulkImportService.new
    end

    # The export endpoint is public, so the locale param is only used when it is
    # a locale of the platform. Anything else (blank, unknown, array) is ignored.
    def export_locale
      requested_locale = params[:locale]
      supported = requested_locale.is_a?(String) && AppConfiguration.instance.settings('core', 'locales').include?(requested_locale)

      supported ? requested_locale : (current_user&.locale || Locale.default.to_s)
    end

    def parser_locale
      @parser_locale ||= bulk_create_params[:locale] || current_user.locale
    end

    def parser_personal_data_enabled
      @parser_personal_data_enabled ||= bulk_create_params[:personal_data] || false
    end

    def file_parser_service
      pages_per_form = Integer(bulk_create_params[:pages_per_form]) if bulk_create_params[:pages_per_form]
      pages_per_form = nil unless pages_per_form&.positive?
      phase_id = params[:id]

      service = find_class(:parser_class)
      @file_parser_service ||= service.new(current_user, parser_locale, phase_id, parser_personal_data_enabled, pages_per_form: pages_per_form)
    end

    def form_exporter_service
      find_class(:exporter_class)
    end

    # Find the class for the given type (exporter_class, parser_class, serializer_class)
    def find_class(class_type)
      model = params[:model]
      format = params[:format]

      return CONSTANTIZER.fetch(model)[class_type] if class_type == :serializer_class

      CONSTANTIZER.fetch(model).fetch(format)[class_type]
    end

    def serializer
      find_class(:serializer_class)
    end

    def supported_model?
      CONSTANTIZER.key?(params[:model])
    end

    def supported_format?
      CONSTANTIZER.fetch(params[:model]).key?(params[:format])
    end

    def imported_draft_records
      if params[:model] == 'idea'
        phase = Phase.find(params[:id])
        creation_phase_id = phase.pmethod.transitive? ? nil : phase.id
        Idea
          .draft
          .in_phase(phase)
          .joins(:idea_import)
          .where(project_id: @project.id, creation_phase_id: creation_phase_id)
          .includes(%i[project idea_import author ideas_phases phases input_topics idea_images])
          .includes([idea_import: :file])
          .order(:created_at)
      end
    end

    # Undoing an approval clears approved_at again; the published filter stays as a
    # second guard for any other path that takes an imported idea out of publication.
    def imported_approved_records
      if params[:model] == 'idea'
        phase = Phase.find(params[:id])
        creation_phase_id = phase.pmethod.transitive? ? nil : phase.id
        Idea
          .published
          .in_phase(phase)
          .joins(:idea_import)
          .where.not(idea_imports: { approved_at: nil })
          .where(project_id: @project.id, creation_phase_id: creation_phase_id)
          .includes(%i[author idea_import])
          .order('idea_imports.approved_at DESC')
      end
    end
  end
end
