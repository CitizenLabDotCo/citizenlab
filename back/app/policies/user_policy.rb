# frozen_string_literal: true

class UserPolicy < ApplicationPolicy
  class Scope < ApplicationPolicy::Scope
    def resolve
      if user&.admin?
        scope.all
      elsif user && !user.normal_user?
        role_service = UserRoleService.new
        scope_for_moderator = scope.none
        projects = role_service.moderatable_projects user
        projects.each do |project|
          scope_for_moderator = scope_for_moderator.or role_service.moderators_for_project(project, scope)
        end
        scope_for_moderator.or scope.where(id: ParticipantsService.new.projects_participants(projects))
      else
        scope.none
      end
    end
  end

  def index?
    user&.active? && !user.normal_user?
  end

  def seats?
    user&.active? && !user.normal_user?
  end

  def billed_admins?
    active_admin?
  end

  def billed_moderators?
    active_admin?
  end

  def intercom_token?
    active? &&
      UserRoleService.new.moderates_something?(user) &&
      AppConfiguration.instance.feature_activated?('intercom') &&
      IntercomMessengerTokenService.new.configured?
  end

  def userjot_identity?
    active_admin_or_moderator? &&
      AppConfiguration.instance.feature_activated?('userjot') &&
      UserjotIdentityService.new.configured?
  end

  def index_xlsx?
    active_admin?
  end

  def create?
    AppConfiguration.instance.feature_activated?('password_login') || active_admin?
  end

  # Signing up with a phone number is part of the password_login (i.e. non-SSO)
  # flow, and additionally needs the sms feature to send the confirmation code.
  def create_phone?
    return false if user.nil? && !AppConfiguration.instance.feature_activated?('sms_login')

    AppConfiguration.instance.feature_activated?('sms') && create?
  end

  def show?
    record.id == user&.id || active_admin_or_moderator? || record.show_public_profile?
  end

  def by_invite?
    record&.invite_pending?
  end

  def check_email?
    true
  end

  # Unlike check_email, which stays available to super admins when password_login
  # is off, there is no phone equivalent of the super admin escape hatch.
  def check_phone?
    app_config = AppConfiguration.instance
    return false if user.nil? && !app_config.feature_activated?('sms_login')

    app_config.feature_activated?('sms') && app_config.feature_activated?('password_login')
  end

  def update?
    user&.active? && (record.id == user.id || (user.admin? && can_manage_record?))
  end

  def destroy?
    record.id == user&.id || (active_admin? && can_manage_record?)
  end

  def block?
    active_admin? && can_manage_record?
  end

  def unblock?
    active_admin? && can_manage_record?
  end

  def blocked_count?
    index?
  end

  def email_bounced_count?
    index?
  end

  def ideas_count?
    true
  end

  def comments_count?
    true
  end

  def participation_stats?
    # Currently, participation_stats is only used in the delete user modal, so only admin
    # users should have access (self is not even used).
    record.id == user&.id || active_admin?
  end

  def update_password?
    user&.active? && (record.id == user.id)
  end

  def view_private_attributes?
    # When the policy was created with a class
    # instead of an instance, record is set to
    # that class.
    instance = if record.is_a? Class
      nil
    else
      record
    end
    !!((user && (instance&.id == user.id || user.admin?)) || instance&.invite_pending?)
  end

  def own_early_access?
    !!user && admin? && record.id == user.id
  end

  def decline_early_access?
    own_early_access?
  end

  def permitted_attributes_for_create
    %i[email locale]
  end

  def permitted_attributes_for_create_phone
    %i[phone locale]
  end

  def permitted_attributes_for_update
    # avatar is allowed even if the feature "user_avatars" is not activated to allow
    # users to remove their avatar.
    shared = [:first_name, :last_name, :avatar, :locale, { onboarding: [:topics_and_areas], custom_field_values: allowed_custom_field_keys, bio_multiloc: CL2_SUPPORTED_LOCALES }]
    shared += [:password] if record.id == user&.id
    shared += [{ early_access_opt_ins: [] }] if own_early_access?
    attributes = admin? ? shared + [roles: %i[type project_id project_folder_id project_reviewer]] : shared
    attributes - verification_service.locked_attributes(record) # locked attributes cannot be updated
  end

  def check_if_exceeds_seats?
    user&.active? && !user.normal_user?
  end

  private

  # Only super admins may act on another super admin's account. The saved roles
  # decide, since the record may already hold the roles being authorized.
  def can_manage_record?
    user.super_admin? || record.highest_role_for(record.roles_in_database) != :super_admin
  end

  def allowed_custom_field_keys
    CustomFieldParamsService.new.custom_field_values_params allowed_custom_fields
  end

  def allowed_custom_fields
    CustomField.registration.not_hidden.where.not(key: locked_custom_fields)
  end

  def locked_custom_fields
    verification_service.locked_custom_fields(record)
  end

  def verification_service
    @verification_service ||= Verification::VerificationService.new
  end
end

UserPolicy.prepend(BulkImportIdeas::Patches::UserPolicy)
