# frozen_string_literal: true

class WebApi::V1::ProjectSerializer < WebApi::V1::BaseSerializer
  attributes(
    :description_preview_multiloc,
    :title_multiloc,
    :comments_count,
    :ideas_count,
    :followers_count,
    :include_all_areas,
    :internal_role,
    :slug,
    :visible_to,
    :created_at,
    :updated_at,
    :header_bg_alt_text_multiloc,
    :listed,
    :track_participation_location,
    :track_participation_device,
    :live_auto_input_topics_enabled,
    :space_id
  )

  # The index endpoint preloads a hash of per-project values to avoid N+1 queries
  attribute :publication_email_enabled do |project, params|
    if params[:publication_email_enabled_per_project]
      !!params.dig(:publication_email_enabled_per_project, project.id)
    else
      !EmailCampaigns::Campaigns::ProjectPublished.exists?(context: project, enabled: false)
    end
  end

  # The index endpoint passes the preloaded value via params to avoid looking it up per project
  attribute :global_publication_email_enabled do |_project, params|
    if params.key?(:global_publication_email_enabled)
      params[:global_publication_email_enabled]
    else
      EmailCampaigns::Campaigns::ProjectPublished.find_by(context_id: nil)&.enabled != false
    end
  end

  attribute :folder_id do |project|
    project.folder&.id
  end

  attribute :publication_status do |object|
    object.admin_publication.effective_publication_status
  end

  attribute :scheduled_status, if: proc { |object, params| can_moderate?(object, params) } do |object|
    admin_pub = object.admin_publication
    admin_pub.scheduled_status unless admin_pub.due_status_transition?
  end

  attribute :scheduled_at, if: proc { |object, params| can_moderate?(object, params) } do |object|
    admin_pub = object.admin_publication
    admin_pub.scheduled_at unless admin_pub.due_status_transition?
  end

  attribute :first_published_at do |object|
    object.admin_publication.first_published_at
  end

  attribute :header_bg do |object|
    object.header_bg && object.header_bg.versions.to_h { |k, v| [k.to_s, v.url] }
  end

  attribute :action_descriptors do |object, params|
    user_requirements_service = params[:user_requirements_service] || Permissions::UserRequirementsService.new(check_groups_and_verification: false)
    Permissions::ProjectPermissionsService.new(object, current_user(params), user_requirements_service:).action_descriptors
  end

  attribute :avatars_count do |object, params|
    avatars_for_project(object, params)[:total_count]
  end

  attribute :participants_count do |object, params|
    use_cache = params[:use_cache].to_s != 'false'

    if use_cache
      participants_service.project_participants_count(object)
    else
      participants_service.project_participants_count_uncached(object)
    end
  end

  attribute :participation_status do |object|
    object.schedule.participation_status
  end

  # Report data is stored and shown to readers of the report, so it leaves the token out.
  attribute :preview_token, if: proc { |object, params|
    !params[:exclude_preview_token] && can_moderate?(object, params)
  }
  attribute :completed_setup_steps, if: proc { |object, params| can_moderate? object, params }

  has_one :admin_publication

  has_many :project_images, serializer: WebApi::V1::ImageSerializer
  has_many :areas
  has_many :global_topics, serializer: WebApi::V1::GlobalTopicSerializer
  has_many :avatars, serializer: WebApi::V1::AvatarSerializer do |object, params|
    avatars_for_project(object, params)[:users]
  end

  has_one :user_follower, record_type: :follower, if: proc { |object, params|
    signed_in? object, params
  } do |object, params|
    user_follower object, params
  end

  has_one :current_phase, serializer: WebApi::V1::PhaseSerializer, record_type: :phase do |project|
    phase = TimelineService.new.current_phase(project)
    phase.project = project if phase # Performance optimization (keep preloaded relationships)
    phase
  end

  # Only while the flag is on: the linkage costs a query per project, and every
  # projects listing pays it.
  has_one :report, serializer: ReportBuilder::WebApi::V1::ReportSerializer, if: proc {
    AppConfiguration.instance.feature_activated?('llm_reporting')
  }, &:report
  # A project's reports are never published, so the list is not for residents.
  has_many :reports, serializer: ReportBuilder::WebApi::V1::ReportSerializer, if: proc { |project, params|
    AppConfiguration.instance.feature_activated?('llm_reporting') && can_moderate?(project, params)
  }

  has_one :highlighted_phase, serializer: WebApi::V1::PhaseSerializer, record_type: :phase do |project|
    phase = project.schedule.highlighted_phase
    phase.project = project if phase # Performance optimization (keep preloaded relationships)
    phase
  end

  def self.avatars_for_project(object, _params)
    AvatarsService.new(participants_service).avatars_for_project(object, limit: 3)
  end

  def self.participants_service
    @participants_service ||= ParticipantsService.new
  end

  def self.user_follower(object, params)
    if params[:user_followers]
      params.dig(:user_followers, [object.id, 'Project'])&.first
    else
      current_user(params)&.follows&.find do |follow|
        follow.followable_id == object.id && follow.followable_type == 'Project'
      end
    end
  end

  def self.can_moderate?(object, params)
    current_user(params) && UserRoleService.new.can_moderate_project?(object, current_user(params))
  end
end

WebApi::V1::ProjectSerializer.include(IdeaAssignment::Extensions::WebApi::V1::ProjectSerializer)
