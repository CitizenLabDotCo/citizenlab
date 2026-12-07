# frozen_string_literal: true

module BulkImportIdeas
  class IdeaPdfImportJob < ApplicationJob
    include Jobs::TrackableJob

    self.priority = 60

    def run(idea_import_files, import_user, locale, phase, personal_data_enabled, _first_idea_index)
      file_parser = Parsers::IdeaPdfFileParser.new(import_user, locale, phase.id, personal_data_enabled)
      import_service = Importers::IdeaImporter.new(import_user, locale)

      all_ideas = []
      idea_import_files.each do |file|
        next if IdeaImport.exists?(file_id: file.id) || unread_file_ids.include?(file.id)

        idea_rows = file_parser.parse_rows(file)
        if idea_rows.empty?
          record_unread_file(file)
          next
        end

        all_ideas += import_service.import(idea_rows)
        track_progress(1)
      end

      SideFxBulkImportService.new.after_success(import_user, phase, 'idea', 'pdf', all_ideas, import_service.imported_users) if all_ideas.any?
      # Raised only now so that the other forms are still imported. The tracker is where
      # the error gets reported: expiring the job counts the empty forms as failed.
      raise forms_not_read_error if unread_file_ids.any? && tracked?

      complete_if_done!
    end

    private

    RETRYABLE_ERRORS = [
      RubyLLM::RateLimitError,
      RubyLLM::OverloadedError,
      RubyLLM::ServerError,
      RubyLLM::ServiceUnavailableError
    ].freeze

    # Kept on the Que job, so that a retry neither parses these files again nor forgets them.
    def unread_file_ids
      @unread_file_ids ||= tracked? ? que_job.data.fetch('unread_file_ids', []).dup : []
    end

    def record_unread_file(file)
      unread_file_ids << file.id
      que_job.update!(data: que_job.data.merge('unread_file_ids' => unread_file_ids)) if tracked?
    end

    def forms_not_read_error
      forms = idea_import_files.each.with_index(first_idea_index).filter_map do |file, number|
        form_label(number, file.num_pages) if unread_file_ids.include?(file.id)
      end
      BulkImportIdeas::Error.new('bulk_import_pdf_forms_not_read', value: forms.join(', '))
    end

    def forms_not_read_error?(error)
      error.is_a?(BulkImportIdeas::Error) && error.key == 'bulk_import_pdf_forms_not_read'
    end

    # The form number and its pages in the uploaded PDF, e.g. "2 (3-4)".
    def form_label(number, pages_per_form)
      pages = [((number - 1) * pages_per_form) + 1, number * pages_per_form].uniq.join('-')
      "#{number} (#{pages})"
    end

    def handle_error(error)
      case error
      when *RETRYABLE_ERRORS then super
      else expire
      end
    end

    def expire
      super
      save_errors
      finalize_failure(idea_import_files, import_user, phase, last_error)
    end

    # Que saves the error only after the job has run, but the tracker can be completed before
    # that, and then the front end stops asking for the errors. So they are saved here first,
    # in the format Que uses (see QueJob#last_error).
    def save_errors
      data = que_job.data
      # When another error ends the job, that error is the job's last error, so the empty
      # forms are recorded next to it (see QueJob#errors_to_report).
      if unread_file_ids.any? && !forms_not_read_error?(last_error)
        data = data.merge('extra_errors' => [forms_not_read_error.to_s])
      end

      que_job.update!(last_error_message: "#{last_error.class}: #{last_error}".slice(0, 500), data: data)
    end

    def last_error
      que_target.que_error
    end

    def finalize_failure(idea_files, user, phase, error)
      SideFxBulkImportService.new.after_failure(user, phase, 'idea', 'pdf', error.to_s)

      remaining = count_missing_imports(idea_files)
      track_progress(remaining, remaining) if remaining > 0
      complete_if_done!
    end

    def count_missing_imports(idea_files)
      file_ids = idea_files.map(&:id)
      file_ids.size - IdeaImport.where(file_id: file_ids).count
    end

    def idea_import_files
      arguments[0]
    end

    def import_user
      arguments[1]
    end

    def phase
      arguments[3]
    end

    def first_idea_index
      arguments[5]
    end

    # Required by Jobs::TrackableJob
    def job_tracking_context
      phase
    end
  end
end
