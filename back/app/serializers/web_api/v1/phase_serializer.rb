# frozen_string_literal: true

class WebApi::V1::PhaseSerializer < WebApi::V1::BaseSerializer
  include Polls::WebApi::V1::PollPhaseSerializer
  include Surveys::WebApi::V1::SurveyPhaseSerializer
  include DocumentAnnotation::WebApi::V1::DocumentAnnotationPhaseSerializer

  attributes :title_multiloc, :start_at, :end_at, :created_at, :updated_at, :ideas_count,
    :participation_method, :placement_type, :submission_enabled, :commenting_enabled,
    :reacting_enabled, :reacting_like_method, :reacting_like_limited_max,
    :reacting_dislike_enabled, :reacting_dislike_method, :reacting_dislike_limited_max,
    :presentation_mode, :available_views, :ideas_order, :input_term, :vote_term,
    :prescreening_mode, :effective_prescreening_mode, :manual_voters_amount, :manual_votes_count,
    :similarity_enabled, :similarity_threshold_title, :similarity_threshold_body

  %i[
    voting_method voting_max_total voting_min_total
    voting_max_votes_per_idea baskets_count voting_min_selected_options
    native_survey_title_multiloc native_survey_button_multiloc allow_multiple_responses
    expire_days_limit reacting_threshold autoshare_results_enabled voting_filtering_enabled
  ].each do |attribute_name|
    attribute attribute_name, if: proc { |phase|
      phase.pmethod.supports_serializing?(attribute_name)
    }
  end

  %i[
    survey_popup_frequency survey_popup_homepage_enabled survey_popup_custom_page_enabled
    survey_popup_after_event_enabled survey_popup_after_vote_enabled
  ].each do |attribute_name|
    attribute attribute_name, if: proc { |phase| phase.pmethod.supports_survey_popup? }
  end

  attribute :votes_count, if: proc { |phase, params|
    phase.pmethod.supports_serializing?(:votes_count) && view_votes?(phase, current_user(params))
  }

  attribute :total_votes_amount, if: proc { |phase, params|
    phase.pmethod.supports_serializing?(:total_votes_amount) && view_votes?(phase, current_user(params))
  } do |phase|
    phase.votes_count + phase.manual_votes_count
  end

  attribute :manual_voters_last_updated_at, if: proc { |phase, params|
    can_moderate?(phase, params)
  }

  has_one :manual_voters_last_updated_by, record_type: :user, serializer: WebApi::V1::UserSerializer, if: proc { |phase, params|
    can_moderate?(phase, params)
  }

  attribute :reviewed_setup_cards, if: proc { |phase, params| can_moderate?(phase, params) }

  attribute :description_multiloc do |object|
    TextImageService.new.render_data_images_multiloc object.description_multiloc, field: :description_multiloc, imageable: object
  end

  attribute :draft_description_multiloc, if: proc { |phase, params|
    can_moderate?(phase, params)
  } do |object|
    TextImageService.new.render_data_images_multiloc object.draft_description_multiloc, field: :draft_description_multiloc, imageable: object
  end

  attribute :previous_phase_end_at_updated do |object|
    object.previous_phase_end_at_updated?
  end

  attribute :report_public do |phase|
    phase.report&.public?
  end

  attribute :custom_form_persisted do |object|
    object.custom_form_persisted?
  end

  attribute :supports_form_logic do |phase|
    phase.pmethod.supports_form_logic?
  end

  attribute :supports_public_visibility do |phase|
    phase.pmethod.supports_public_visibility?
  end

  attribute :supports_survey_form do |phase|
    phase.pmethod.supports_survey_form?
  end

  attribute :user_data_collection do |phase|
    phase.pmethod.user_data_collection
  end

  attribute :user_fields_in_form_enabled do |phase|
    phase.pmethod.user_fields_in_form_enabled?
  end

  attribute :allow_anonymous_participation do |phase|
    # Resolved through the service so an action that still inherits the global
    # 'visiting' permission is read the same way as an overridden one.
    posting_permission = Permissions::PermissionInheritanceService.new.find(phase, 'posting_idea')
    posting_permission&.permitted_by == 'everyone' || phase.allow_anonymous_participation
  end

  attribute :action_descriptors do |phase, params|
    user_requirements_service = params[:user_requirements_service] || Permissions::UserRequirementsService.new(check_groups_and_verification: false)
    Permissions::PhasePermissionsService.new(phase, current_user(params), user_requirements_service:, request: params[:request]).action_descriptors
  end

  belongs_to :project

  has_one :user_basket, if: proc { |object, params|
    signed_in? object, params
  } do |object, params|
    user_basket object, params
  end

  has_one :report, serializer: ReportBuilder::WebApi::V1::ReportSerializer, &:report
  # Most of a phase's reports are drafts, whose ids and number are not for residents.
  has_many :reports, serializer: ReportBuilder::WebApi::V1::ReportSerializer, if: proc { |phase, params|
    can_moderate?(phase, params)
  }

  has_many :permissions

  def self.user_basket(object, params)
    preloaded_user_basket = params.dig(:user_baskets, object.id)&.first
    preloaded_user_basket || current_user(params)&.baskets&.select do |basket|
      basket.phase_id == object.id
    end&.first
  end

  def self.can_moderate?(phase, params)
    current_user(params) && UserRoleService.new.can_moderate?(phase, current_user(params))
  end

  def self.view_votes?(phase, user)
    return true if user && UserRoleService.new.can_moderate?(phase, user)

    phase.complete?
  end
end
