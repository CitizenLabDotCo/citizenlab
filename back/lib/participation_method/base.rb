# frozen_string_literal: true

module ParticipationMethod
  class Base
    SUPPORTED_REACTION_MODES = [].freeze

    def self.all_methods
      [
        CommonGround,
        CommunityMonitorSurvey,
        DocumentAnnotation,
        Ideation,
        Information,
        NativeSurvey,
        Poll,
        Proposals,
        Survey,
        Volunteering,
        Voting
      ]
    end

    def initialize(phase)
      @phase = phase
    end

    attr_reader :phase

    def additional_export_columns
      []
    end

    def allowed_extra_field_input_types
      []
    end

    def allowed_ideas_orders
      []
    end

    # Only consulted for methods that support public visibility, since that is the condition on the
    # validation. Card is the default of both view columns, so every phase row satisfies it, and
    # methods that show inputs publicly widen it to the views they actually offer.
    def allowed_presentation_modes
      %w[card]
    end

    def assign_defaults(input)
      # Default is to do nothing.
    end

    def assign_defaults_for_phase
      # Default is to do nothing.
    end

    def budget_in_form?(_user)
      false
    end

    def constraints
      {}
    end

    def create_default_form!
      # Default is to do nothing.
    end

    def ensure_default_form!
      form = custom_form

      if form.new_record?
        form = create_default_form!
        form&.participation_context&.reload_custom_form
      elsif !form.custom_fields.exists?
        ActiveRecord::Base.transaction do
          default_fields(form).reverse_each do |field|
            field.save!
            field.move_to_top
          end
        end
        form.custom_fields.reload
      end

      form
    end

    def custom_form
      context = transitive? ? phase.project : phase
      context.custom_form || CustomForm.new(participation_context: context)
    end

    # Whether editing the form once responses exist is part of the method's normal
    # operation (continuously-running methods). When false, automated channels (the
    # MCP form tools) refuse such edits because they could destroy submitted answers;
    # the admin UI is not bound by this and allows them behind an explicit warning.
    def form_editable_after_responses?
      false
    end

    def supports_form_logic?
      false
    end

    def default_fields(_custom_form)
      []
    end

    def everyone_tracking_enabled?
      false
    end

    def generate_slug(input)
      # Input is not created in this participation method,
      # so the default is to return nothing.
    end

    # Remove after unified status implementation
    def idea_status_method
      self.class.method_str
    end

    # Should an admin be able to set permissions for disabled actions?
    def return_disabled_actions?
      false
    end

    def supported_email_campaigns
      campaigns = %w[project_phase_started]
      campaigns += %w[comment_deleted_by_admin comment_on_idea_you_follow comment_on_your_comment] if supports_commenting?
      campaigns += %w[idea_published mention_in_official_feedback official_feedback_on_idea_you_follow] if supports_public_visibility?
      campaigns += %w[status_change_on_idea_you_follow] if supports_status?
      campaigns
    end

    def supports_assignment?
      false
    end

    def supports_automated_statuses?
      false
    end

    def built_in_title_required?
      false
    end

    def supports_commenting?
      false
    end

    def supports_edits_after_publication?
      true
    end

    def supports_exports?
      false
    end

    def supports_private_attributes_in_export?
      false
    end

    def supports_input_term?
      false
    end

    def supports_vote_term?
      false
    end

    def supports_inputs_without_author?
      true
    end

    def allow_posting_again_after
      0.seconds
    end

    def supports_permitted_by_everyone?
      false
    end

    def supports_public_visibility?
      false
    end

    # @param mode [String, nil] One of the values in Reaction::MODES. If nil, checks
    #   whether any reaction modes are supported.
    def supports_reacting?(mode = nil)
      if mode
        self.class::SUPPORTED_REACTION_MODES.include?(mode)
      else
        self.class::SUPPORTED_REACTION_MODES.present?
      end
    end

    def supports_serializing?(_attribute)
      false
    end

    def supports_serializing_input?(_attribute)
      false
    end

    def supports_standalone_placement?
      false
    end

    # Returns whether this participation method supports idea statuses?
    def supports_status?
      false
    end

    # Returns whether this participation method supports new input submissions from
    # end-users.
    def supports_submission?
      false
    end

    def supports_survey_form?
      false
    end

    # Returns whether the platform can invite residents to this method's survey with a popup.
    def supports_survey_popup?
      false
    end

    # Returns whether this method's input form responses can be exported as a PDF
    # (branded cover page + one card per response). True for the survey and
    # ideation families; excludes methods without a real input form (e.g.
    # common_ground, voting).
    def supports_input_pdf_export?
      false
    end

    def supports_toxicity_detection?
      true
    end

    # Returns whether inputs in this participation method can be moved to another phase.
    def transitive?
      false
    end

    def destroy_ideas_on_phase_destroy?
      false
    end

    def use_reactions_as_votes?
      false
    end

    def follow_idea_on_idea_submission?
      false
    end

    def validate_phase
      # Default is to do nothing.
    end

    def automatically_assign_idea?
      false
    end

    def supports_event_attendance?
      true
    end

    def supports_custom_field_categories?
      false
    end

    # Only implemented in native_survey and community monitor
    def user_data_collection
      'all_data'
    end

    # Distinct from 'demographics_only', which also drops the user id but keeps
    # the demographic answers.
    def fully_anonymous?
      user_data_collection == 'anonymous'
    end

    # 'demographics_only' keeps the demographics but drops the respondent's
    # identity, so only 'all_data' may name an author.
    def identifies_author?
      user_data_collection == 'all_data'
    end

    # Only implemented in native_survey, community monitor and ideation
    def user_fields_in_form_enabled?
      false
    end

    # Whether to add a reaction to inputs when they are submitted.
    # See +Idea::SUBMISSION_STATUSES+ for what it means for an input to be considered
    # submitted.
    #
    # One issue with this is that reactions aren’t scoped to a specific phase, and an
    # input can be associated with multiple phases. In practice, though, ideas are
    # typically associated with only one phase before submission, even if this isn’t
    # enforced.
    #
    # Currently, a reaction will be added only if at least one of the input’s phases has
    # +add_autoreaction_to_inputs?+ set to true — which, in principle, should be just one
    # phase.
    def add_autoreaction_to_inputs?
      false
    end

    private

    def proposed_budget_in_form?
      false
    end
  end
end
