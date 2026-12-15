# frozen_string_literal: true

class WebApi::V1::UsersController < ApplicationController
  include BlockingProfanity
  include UserCookies
  include EnforceUserSso

  before_action :sso_enforced?, only: %i[check_email create]
  before_action :set_user, only: %i[show update destroy ideas_count comments_count block unblock participation_stats]
  skip_before_action :authenticate_user, only: %i[create create_phone show check_email check_phone by_invite ideas_count comments_count]

  rescue_from Pundit::NotAuthorizedError, with: :user_not_authorized

  def index
    authorize :user, :index?

    @users = policy_scope User

    @users = @users.in_group(Group.find(params[:group])) if params[:group]
    @users = @users.registered unless params[:include_inactive]
    @users = @users.blocked if params[:only_blocked]
    @users = @users.email_bounced if params[:only_email_bounced]
    @users = @users.search_by_all(params[:search]) if params[:search].present?

    # Filter by project participants
    if params[:project].present?
      # Block access to project participants list if private_attributes_in_export is disabled
      raise ActiveRecord::RecordNotFound unless AppConfiguration.instance.private_attributes_in_export?

      project = Project.find(params[:project])
      participant_ids = ParticipantsService.new.project_participants(project).pluck(:id)
      @users = @users.where(id: participant_ids)
    end

    @users = @users.can_moderate(params[:can_moderate_project]) if params[:can_moderate_project].present?
    @users = @users.can_moderate if params[:can_moderate].present?

    @users = @users.not_project_moderator(params[:is_not_project_moderator]) if params[:is_not_project_moderator].present?
    @users = @users.not_project_folder_moderator(params[:is_not_folder_moderator]) if params[:is_not_folder_moderator].present?
    @users = @users.not_space_moderator(params[:is_not_space_moderator]) if params[:is_not_space_moderator].present?
    @users = @users.not_citizenlab_member if params[:not_citizenlab_member].present?

    @users = @users.project_reviewers(Utils.to_bool(params[:project_reviewer])) if params.key?(:project_reviewer)

    @users = @users.admin if params[:admins_only].present?
    @users = @users.project_moderator if params[:project_moderators_only].present?
    @users = @users.project_folder_moderator if params[:folder_moderators_only].present?
    @users = @users.space_moderator if params[:space_moderators_only].present?

    sort_by_sort_param if params[:search].blank?

    @users = paginate @users
    @users = @users.includes(custom_field_answers: :custom_field)

    LogActivityJob.perform_later(current_user, 'searched_users', current_user, Time.now.to_i, payload: { search_query: params[:search] }) if params[:search].present?
    render json: linked_json(@users, WebApi::V1::UserSerializer, params: jsonapi_serializer_params)
  end

  def seats
    authorize :user, :seats?

    attributes = {
      admins_number: User.billed_admins.count,
      moderators_number: User.billed_moderators.count
    }
    render json: raw_json(attributes)
  end

  def billed_admins
    authorize :user, :billed_admins?
    @users = paginate(User.billed_admins).includes(custom_field_answers: :custom_field)
    render json: linked_json(@users, WebApi::V1::UserSerializer, params: jsonapi_serializer_params)
  end

  def billed_moderators
    authorize :user, :billed_moderators?
    @users = paginate(User.billed_moderators).includes(custom_field_answers: :custom_field)
    render json: linked_json(@users, WebApi::V1::UserSerializer, params: jsonapi_serializer_params)
  end

  def index_xlsx
    if params[:project].present?
      authorize Project.find(params[:project]), :index_xlsx?
    else
      authorize :user, :index_xlsx?
    end

    @users = policy_scope User
    @users = @users.registered unless params[:include_inactive]

    @users = @users.in_group(Group.find(params[:group])) if params[:group]

    # Filter by project participants for export
    if params[:project].present?
      project = Project.find(params[:project])
      participant_ids = ParticipantsService.new.project_participants(project).pluck(:id)
      @users = @users.where(id: participant_ids)
    end
    @users = @users.where(id: params[:users]) if params[:users]
    xlsx = XlsxService.new.generate_users_xlsx @users.includes(:identities, :verifications), view_private_attributes: view_private_attributes?

    LogActivityJob.perform_later(current_user, 'exported_users_sheet', current_user, Time.now.to_i)

    send_data xlsx, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename: 'users.xlsx'
  end

  def ping
    skip_authorization

    # Allows us to return a different response when a user hits an admin route in the front-end
    if params[:admin].present? && current_user&.normal_user?
      head :forbidden
      return
    end

    # The front-end can't read the auth token, so it learns when the session ends from here.
    render json: { expires_at: AuthToken::AuthToken.new(token: token).payload['exp'] }
  end

  def intercom_token
    authorize :user, :intercom_token?

    token = IntercomMessengerTokenService.new.token(current_user)
    render json: raw_json({ token: })
  end

  # "Not now" to the invitation to try an early access feature.
  def decline_early_access
    @user = current_user
    authorize @user, :decline_early_access?

    if @user.decline_early_access(params.require(:feature))
      render json: WebApi::V1::UserSerializer.new(@user, params: jsonapi_serializer_params).serializable_hash
    else
      render json: { errors: @user.errors.details }, status: :unprocessable_entity
    end
  end

  def userjot_identity
    authorize :user, :userjot_identity?

    render json: raw_json(UserjotIdentityService.new.identity(current_user))
  end

  def me
    @user = current_user
    skip_authorization

    if @user
      params = jsonapi_serializer_params unread_notifications: @user.notifications.unread.size
      render json: WebApi::V1::UserSerializer.new(@user, params: params).serializable_hash
    else
      head :not_found
    end
  end

  def show
    render json: WebApi::V1::UserSerializer.new(@user, params: jsonapi_serializer_params).serializable_hash
  end

  def by_invite
    @user = Invite.find_by!(token: params[:token])&.invitee
    authorize @user
    show
  end

  # To validate an email without creating a user and return which action to go to next
  def check_email
    authorize :user, :check_email?
    email = params[:user][:email]

    unless User::EMAIL_REGEX.match?(email)
      render json: { errors: { email: [{ error: 'invalid', value: email }] } }, status: :unprocessable_entity
      return
    end

    @user = User.find_by_cimail(email)

    # If password_login is disabled, we only allow super admins to use this endpoint
    if !app_configuration.feature_activated?('password_login') && !@user&.super_admin?
      render json: { errors: { email: [{ error: 'password_login_disabled', value: email }] } }, status: :forbidden
      return
    end

    if @user&.invite_pending?
      render json: { errors: { email: [{ error: 'taken_by_invite', value: email, inviter_email: @user.invitee_invite&.inviter&.email }] } }, status: :unprocessable_entity
      return
    end

    RequestEmailConfirmationCodeJob.perform_now(@user) if auto_send_code?(@user, :email_confirmation)
    render_check_action(@user, :email_confirmation)
  end

  # The phone counterpart of check_email: validates a phone number without
  # creating a user and returns which action to go to next. Invites are never
  # sent to a phone number, so there is no taken_by_invite case here.
  def check_phone
    authorize :user, :check_phone?
    phone = params[:user][:phone]
    parsed = Phonelib.parse(phone)

    if parsed.invalid?
      render json: { errors: { phone: [{ error: 'invalid', value: phone }] } }, status: :unprocessable_entity
      return
    end

    unless EmailCampaigns::Sms::AllowedCountries.allowed?(parsed.country)
      render json: { errors: { phone: [{ error: 'unsupported_country', value: phone }] } }, status: :unprocessable_entity
      return
    end

    @user = User.find_by_phone_number(parsed.e164)

    RequestPhoneConfirmationCodeJob.issue_code_and_deliver_later(@user) if auto_send_code?(@user, :phone_confirmation)
    render_check_action(
      @user,
      :phone_confirmation,
      code_retry_after: @user&.phone_confirmation&.seconds_until_resend_allowed.to_i
    )
  end

  def create
    @user = User.new
    saved = UserService.upsert_in_web_api(@user, permitted_attributes(@user)) do
      authorize @user
    end
    if saved
      claim_tokens = params.dig(:user, :claim_tokens)
      SideFxUserService.new.after_create(@user, current_user, claim_tokens:)

      render json: WebApi::V1::UserSerializer.new(
        @user,
        params: jsonapi_serializer_params
      ).serializable_hash, status: :created
    else
      SideFxUserService.new.after_error(@user, request&.remote_ip)

      render json: { errors: @user.errors.details }, status: :unprocessable_entity
    end
  end

  # The phone counterpart of create. Kept separate from create so the email
  # signup flow (and its SSO enforcement, which is email-based) is untouched.
  def create_phone
    @user = User.new
    authorize @user, :create_phone?

    phone = params.dig(:user, :phone)
    parsed = Phonelib.parse(phone)

    if parsed.invalid?
      render json: { errors: { phone: [{ error: 'invalid', value: phone }] } }, status: :unprocessable_entity
      return
    end

    unless EmailCampaigns::Sms::AllowedCountries.allowed?(parsed.country)
      render json: { errors: { phone: [{ error: 'unsupported_country', value: phone }] } }, status: :unprocessable_entity
      return
    end

    if UserService.upsert_in_web_api(@user, permitted_attributes(@user))
      claim_tokens = params.dig(:user, :claim_tokens)
      SideFxUserService.new.after_create(@user, current_user, claim_tokens:)

      render json: WebApi::V1::UserSerializer.new(
        @user,
        params: jsonapi_serializer_params
      ).serializable_hash, status: :created
    else
      SideFxUserService.new.after_error(@user, request&.remote_ip)

      render json: { errors: @user.errors.details }, status: :unprocessable_entity
    end
  end

  def update
    saved = UserService.upsert_in_web_api(@user, update_params) do
      verify_profanity @user
      remove_image_if_requested!(@user, update_params, :avatar)
      authorize(@user)
    end

    if saved
      SideFxUserService.new.after_update(@user, current_user)
      render json: WebApi::V1::UserSerializer.new(
        @user,
        params: jsonapi_serializer_params
      ).serializable_hash, status: :ok
    else
      render json: { errors: @user.errors.details }, status: :unprocessable_entity
    end
  end

  def destroy
    delete_participation_data = ActiveModel::Type::Boolean.new.cast(params[:delete_participation_data])
    ban_email = ActiveModel::Type::Boolean.new.cast(params[:ban_email])

    # Users deleting their own account are signed out, also at their SSO provider if
    # it supports that. As when signing out, the front-end sends them to logout_url.
    deleting_self = @user == current_user
    logout_url = sso_logout_url if deleting_self

    DeleteUserJob.perform_now(
      @user.id,
      current_user,
      delete_participation_data:,
      ban_email:,
      ban_reason: params[:ban_reason]
    )

    AuthToken::Cookie.clear(response) if deleting_self
    if logout_url
      render json: { logout_url: logout_url }, status: :ok
    else
      head :ok
    end
  end

  def block
    block_end_at = Time.zone.now + app_configuration.settings('user_blocking', 'duration').days

    authorize @user, :block?
    if @user.update(
      block_start_at: Time.zone.now,
      block_end_at: block_end_at,
      block_reason: params.dig(:user, :block_reason)
    )
      SideFxUserService.new.after_block(@user, current_user)

      render json: WebApi::V1::UserSerializer.new(@user, params: jsonapi_serializer_params).serializable_hash
    else
      render json: { errors: @user.errors.details }, status: :unprocessable_entity
    end
  end

  def unblock
    authorize @user, :unblock?
    if @user.update(block_start_at: nil, block_end_at: nil, block_reason: nil)
      SideFxUserService.new.after_unblock(@user, current_user)

      render json: WebApi::V1::UserSerializer.new(@user, params: jsonapi_serializer_params).serializable_hash
    else
      render json: { errors: @user.errors.details }, status: :unprocessable_entity
    end
  end

  def ideas_count
    ideas = policy_scope(IdeasFinder.new({}, scope: @user.ideas.published, current_user: current_user).find_records)
    render json: raw_json({ count: ideas.count }), status: :ok
  end

  def blocked_count
    authorize :user, :blocked_count?
    render json: raw_json({ count: User.all.blocked.count }, type: 'blocked_users_count'), status: :ok
  end

  def email_bounced_count
    authorize :user, :email_bounced_count?
    render json: raw_json({ count: policy_scope(User).email_bounced.count }, type: 'email_bounced_users_count'), status: :ok
  end

  def comments_count
    count = policy_scope(@user.comments.published).count
    render json: raw_json({ count: count }), status: :ok
  end

  def participation_stats
    stats = ParticipantsService.new.user_participation_stats(@user)
    render json: raw_json(stats)
  end

  def update_password
    @user = current_user
    authorize @user
    # `no_password?` users (email-only, SSO) have no current password to confirm, so they can
    # set a first one. This is not a login: they are already authenticated as `current_user`.
    if @user.no_password? || @user.authenticate(params[:user][:current_password])
      if @user.update(password: params[:user][:password])
        reset_jwt_cookie
        render json: WebApi::V1::UserSerializer.new(
          @user,
          params: jsonapi_serializer_params
        ).serializable_hash
      else
        render json: { errors: @user.errors.details }, status: :unprocessable_entity
      end
    else
      render json: { errors: { current_password: [{ error: 'invalid' }] } }, status: :unprocessable_entity
    end
  end

  def check_if_exceeds_seats
    authorize :user, :check_if_exceeds_seats?
    result = UserExceedsSeatsService.new(user_exceeds_seats_params).execute
    render json: raw_json({ value: result })
  end

  private

  def set_user
    @user = User.find params[:id]
    authorize @user
  rescue ActiveRecord::RecordNotFound
    send_error(nil, 404)
  end

  def sort_by_sort_param
    @users = case params[:sort]
    when 'created_at'
      @users.order(created_at: :asc)
    when '-created_at'
      @users.order(created_at: :desc)
    # Without a tie-breaker the order of equal values is undefined, which makes
    # paginated results non-deterministic
    when 'registration_completed_at'
      @users.order('registration_completed_at ASC NULLS LAST', created_at: :asc)
    # NULLs only reach this branch when include_inactive is set (the admin and manager
    # tabs), where a pending invite should read as the most recent.
    when '-registration_completed_at'
      @users.order('registration_completed_at DESC NULLS FIRST', created_at: :desc)
    when 'last_active_at'
      @users.order(Arel.sql('last_active_at IS NOT NULL, last_active_at ASC'))
    when '-last_active_at'
      @users.order(Arel.sql('last_active_at IS NULL, last_active_at DESC'))
    when 'last_name'
      @users.order(last_name: :asc)
    when '-last_name'
      @users.order(last_name: :desc)
    # Sorting by email would reveal private data, so without permission the sort is ignored.
    when 'email'
      view_private_attributes? ? @users.order(email: :asc) : @users
    when '-email'
      view_private_attributes? ? @users.order(email: :desc) : @users
    when 'role'
      @users.order_role(:asc)
    when '-role'
      @users.order_role(:desc)
    when nil
      @users
    else
      raise ApiError.new(:unsupported_sort_parameter, status: 400)
    end
  end

  def view_private_attributes?
    policy(@user || User).view_private_attributes?
  end

  def update_params
    @update_params ||= permitted_attributes(@user).tap do |attrs|
      attrs[:onboarding] = @user.onboarding.merge(attrs[:onboarding].to_h)
      stored_values = CustomFieldValuesTransitionService.new.custom_field_values(@user)
      attrs[:custom_field_values] = params_service.updated_custom_field_values(stored_values, attrs[:custom_field_values].to_h)
      CustomFieldService.new.compact_custom_field_values!(attrs[:custom_field_values])

      first_name = attrs[:first_name]
      last_name = attrs[:last_name]

      if @user.first_name.blank? && @user.last_name.blank? && first_name.present? && last_name.present?
        attrs[:slug] = UserSlugService.new.generate_slug(@user, [first_name, last_name].compact.join(' '))
      end

      # Even if the feature is not activated, we still want to allow the user to remove
      # their avatar.
      if !app_configuration.feature_activated?('user_avatars') && !attrs[:avatar].nil?
        attrs.delete(:avatar)
      end
    end.permit!
  end

  def app_configuration
    @app_configuration ||= AppConfiguration.instance
  end

  def params_service
    @params_service ||= CustomFieldParamsService.new
  end

  def user_exceeds_seats_params
    params.permit(:seat_type, :user_id, :user_email)
  end

  # Shared by check_email and check_phone: given the account that owns the
  # submitted identifier (nil when there is none) and the name of the confirmation
  # that covers that identifier, tell the frontend which step to go to next.
  # code_retry_after is passed for phone only: only SMS codes have a minimum
  # interval between requests, and the confirmation step counts it down instead
  # of offering a resend the backend would reject.
  def render_check_action(user, confirmation_name, code_retry_after: nil)
    render json: raw_json({ action: check_action(user, confirmation_name), code_retry_after: code_retry_after }.compact)
  end

  def check_action(user, confirmation_name)
    return 'terms' if user.nil?
    return 'password' if !user.confirmation_pending?(confirmation_name) && !user.no_password?

    'confirm'
  end

  # Users who still have to confirm, and users without a password, get a code sent
  # automatically. The callers send it themselves, because email codes are sent
  # inline while SMS codes are only issued inline and delivered from a job.
  def auto_send_code?(user, confirmation_name)
    return false if check_action(user, confirmation_name) != 'confirm'

    # If users already have a code_reset_count > 0,
    # they tried to log in previously and failed. In this case, we don't
    # automatically resend the code, because otherwise we
    # might too easily reach the retry limit. So they will
    # have to request it themselves
    reset_count = user.public_send(confirmation_name)&.code_reset_count || 0
    reset_count == 0
  end
end
