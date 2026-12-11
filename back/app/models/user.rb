# frozen_string_literal: true

require Rails.root.join('lib/email_domain_blacklist')

# == Schema Information
#
# Table name: users
#
#  id                        :uuid             not null, primary key
#  email                     :string
#  password_digest           :string
#  slug                      :string
#  roles                     :jsonb
#  reset_password_token      :string
#  created_at                :datetime         not null
#  updated_at                :datetime         not null
#  avatar                    :string
#  first_name                :string
#  last_name                 :string
#  locale                    :string
#  bio_multiloc              :jsonb
#  invite_status             :string
#  registration_completed_at :datetime
#  verified                  :boolean          default(FALSE), not null
#  email_confirmed_at        :datetime
#  confirmation_required     :boolean          default(TRUE), not null
#  block_start_at            :datetime
#  block_reason              :string
#  block_end_at              :datetime
#  new_email                 :string
#  followings_count          :integer          default(0), not null
#  onboarding                :jsonb            not null
#  unique_code               :string
#  last_active_at            :datetime
#  imported                  :boolean          default(FALSE), not null
#  token_expiry_key          :string
#  phone                     :string
#  new_phone                 :string
#  phone_confirmed_at        :datetime
#  early_access_opt_ins      :jsonb            not null
#  early_access_prompts      :jsonb            not null
#  merge_target_email        :string
#  email_bounced_at          :datetime
#  email_bounce_reason       :string
#
# Indexes
#
#  index_users_on_email                      (email)
#  index_users_on_email_bounced_at           (email_bounced_at) WHERE (email_bounced_at IS NOT NULL)
#  index_users_on_phone                      (phone) UNIQUE WHERE (phone IS NOT NULL)
#  index_users_on_registration_completed_at  (registration_completed_at)
#  index_users_on_roles                      (roles) USING gin
#  index_users_on_slug                       (slug) UNIQUE
#  index_users_on_token_expiry_key           (token_expiry_key)
#  index_users_on_unique_code                (unique_code) UNIQUE
#  users_unique_lower_email_idx              (lower((email)::text)) UNIQUE
#
class User < ApplicationRecord
  include EmailCampaigns::UserDecorator
  include Onboarding::UserDecorator
  include Polls::UserDecorator
  include Volunteering::UserDecorator
  include UserRoles
  include UserGroups
  include UserVerification
  include UserPasswordValidations
  include PgSearch::Model
  include UserDoorkeeper
  include Answerable

  GENDERS = %w[male female unspecified].freeze
  INVITE_STATUSES = %w[pending accepted].freeze
  EMAIL_REGEX = /\A([^@\s]+)@((?:[-a-z0-9]+\.)+[a-z]{2,})\z/i
  EMAIL_DOMAIN_BLACKLIST = EmailDomainBlacklist.load
  EMAIL_DOMAIN_BLOCKED_ERROR_CODE = 'zrb-42'
  EMAIL_BANNED_ERROR_CODE = 'zrb-43'

  # NOTE: Apr 2026 - Slug is still generated but no longer used in the codebase.
  # It will be removed in the near future when we are sure there is no further use for it.
  slug from: proc { |user| UserSlugService.new.generate_slug(user, user.full_name) }, if: proc { |user| !user.invite_pending? }

  class << self
    # Asynchronously deletes all users in a specified scope with associated side effects.
    # By default, this method deletes all users on the platform.
    #
    # Users that already have a pending +DeleteUserJob+ are skipped. Because the jobs are
    # spread out over time, a sweep is still in flight long after it was started, and a
    # second sweep would otherwise enqueue a duplicate job for every remaining user.
    def destroy_all_async(scope = User)
      pending = user_ids_with_pending_deletion_job
      ids, skipped = scope.pluck(:id).partition { |id| pending.exclude?(id) }

      if skipped.any?
        Rails.logger.warn(
          "User.destroy_all_async: skipping #{skipped.size} user(s) that already have a pending DeleteUserJob."
        )
      end

      ids.each.with_index do |id, idx|
        # Spread out the deletion of users to avoid throttling.
        # Note: No need to update member counts if we're deleting all users, as the count will never be seen.
        DeleteUserJob.set(wait: (idx / 5.0).seconds).perform_later(id, update_member_counts: false)
      end
    end

    # @return [Set<String>] ids of the users of the current tenant that have a
    #   +DeleteUserJob+ enqueued which has not run to completion yet.
    def user_ids_with_pending_deletion_job
      QueJob
        .by_job_class(DeleteUserJob)
        .all_by_tenant_schema_name(Apartment::Tenant.current)
        .not_finished
        .not_expired
        .pluck(:args)
        .filter_map { |args| deletion_job_user_id(args.first) }
        .to_set
    end
    private :user_ids_with_pending_deletion_job

    # +DeleteUserJob+ accepts either a user id or a user, the latter being serialized by
    # ActiveJob as a global id.
    def deletion_job_user_id(job_data)
      argument = job_data&.dig('arguments', 0)

      case argument
      when String then argument
      when Hash then argument['_aj_globalid']&.split('/')&.last
      end
    end
    private :deletion_job_user_id

    def early_access_opt_ins_json_schema
      {
        'type' => 'array',
        'uniqueItems' => true,
        'items' => { 'type' => 'string' }
      }
    end

    def early_access_prompts_json_schema
      {
        'type' => 'object',
        'additionalProperties' => {
          'type' => 'object',
          'additionalProperties' => false,
          'properties' => {
            'declines' => { 'type' => 'integer', 'minimum' => 0 },
            'last_declined_at' => { 'type' => 'string', 'format' => 'date-time' },
            'enabled_at' => { 'type' => 'string', 'format' => 'date-time' },
            'turned_off_at' => { 'type' => 'string', 'format' => 'date-time' }
          }
        }
      }
    end

    def onboarding_json_schema
      {
        'type' => 'object',
        'propertyNames' => {
          'type' => 'string',
          'enum' => ['topics_and_areas']
        },
        'properties' => {
          'topics_and_areas' => {
            'type' => 'string',
            'enum' => ['satisfied']
          }
        }
      }
    end

    # Returns the user record from the database which matches the specified
    # email address (case-insensitive) or `nil`.
    # @param email [String] The email of the user
    # @return [User, nil] The user record or `nil` if none could be found.
    def find_by_cimail(email)
      where('lower(email) = lower(?)', email).first
    end

    # Returns the user record from the database whose phone number matches the
    # specified one, compared on the canonical E.164 form, or `nil`. Unparseable
    # numbers never match (in particular they must not match users without a
    # phone number).
    # @param phone [String] The phone number of the user
    # @return [User, nil] The user record or `nil` if none could be found.
    def find_by_phone_number(phone)
      normalized = Phonelib.parse(phone).e164.presence
      return nil if normalized.nil?

      find_by(phone: normalized)
    end

    def oldest_admin
      active.admin.order(:created_at).reject(&:super_admin?).first
    end
  end

  has_secure_password validations: false
  mount_base64_uploader :avatar, AvatarUploader

  pg_search_scope :search_by_all,
    against: %i[first_name last_name email],
    using: { tsearch: { prefix: true } }

  pg_search_scope :by_full_name,
    against: %i[first_name last_name],
    using: { tsearch: { prefix: true } }

  pg_search_scope :by_first_name,
    against: [:first_name],
    using: { tsearch: { prefix: true } }

  scope :by_username, lambda { |username|
    AppConfiguration.instance.feature_activated?('abbreviated_user_names') ? by_first_name(username) : by_full_name(username)
  }

  scope :from_follows, (proc do |follows|
    where(id: joins(:follows).where(follows: follows))
  end)

  has_many :ideas, -> { order(:project_id) }, foreign_key: :author_id, dependent: :nullify
  has_many :idea_exposures, dependent: :destroy
  has_many :pulse_checks, dependent: :destroy
  has_many :email_bans, foreign_key: :banned_by_id, dependent: :nullify
  has_many :manual_votes_last_updated_ideas, class_name: 'Idea', foreign_key: :manual_votes_last_updated_by_id, dependent: :nullify
  has_many :manual_voters_last_updated_phases, class_name: 'Phase', foreign_key: :manual_voters_last_updated_by_id, dependent: :nullify
  has_many :comments, foreign_key: :author_id, dependent: :nullify
  has_many :internal_comments, foreign_key: :author_id, dependent: :nullify
  has_many :official_feedbacks, dependent: :nullify
  has_many :reactions, dependent: :nullify
  has_many :event_attendances, -> { order(:event_id) }, class_name: 'Events::Attendance', foreign_key: :attendee_id, dependent: :destroy
  has_many :attended_events, through: :event_attendances, source: :event
  has_many :follows, -> { order(:followable_id) }, class_name: 'Follower', dependent: :destroy
  has_many :cosponsorships, dependent: :destroy
  has_many :cosponsored_ideas, through: :cosponsorships, source: :idea
  has_many :files, class_name: 'Files::File', foreign_key: :uploader_id, inverse_of: :uploader, dependent: :nullify
  has_many :claim_tokens, foreign_key: :pending_claimer_id, inverse_of: :pending_claimer, dependent: :destroy

  before_validation :sanitize_bio_multiloc, if: :bio_multiloc
  before_validation :sanitize_first_name, if: :first_name_changed?
  before_validation :sanitize_last_name, if: :last_name_changed?
  before_validation :normalize_phone, if: :phone_changed?
  before_validation :normalize_new_phone, if: :new_phone_changed?

  # auto_confirm_on_invite_accept must run before complete_registration, as the former can set confirmation_required to false,
  # which is a condition for complete_registration to set registration_completed_at
  # By putting it on the line before complete_registration, and using prepend: true, we ensure it runs before complete_registration.
  # An address typed in while accepting was never proven to belong to the invitee, so it goes through the normal confirmation.
  before_validation :auto_confirm_on_invite_accept, if: -> { invite_status_change&.last == 'accepted' && (!email_changed? || email_changed_only_in_case?) }, prepend: true
  before_validation :complete_registration

  before_save :track_early_access_switches, if: -> { persisted? && early_access_opt_ins_changed? }

  # A bounce belongs to the address, so a different address starts clean.
  before_save :clear_email_bounce, if: -> { persisted? && email_changed? && !email_changed_only_in_case? }

  has_many :identities, dependent: :destroy
  has_many :spam_reports, dependent: :nullify
  has_many :activities, dependent: :nullify
  has_many :inviter_invites, class_name: 'Invite', foreign_key: :inviter_id, dependent: :nullify
  has_one :invitee_invite, class_name: 'Invite', foreign_key: :invitee_id, dependent: :destroy
  has_many :confirmations, dependent: :destroy
  has_one :email_confirmation, dependent: :destroy
  has_one :new_email_confirmation, dependent: :destroy
  has_one :phone_confirmation, dependent: :destroy
  has_one :new_phone_confirmation, dependent: :destroy
  has_one :merge_account_confirmation, dependent: :destroy
  has_many :baskets, -> { order(:phase_id) }
  before_destroy :destroy_baskets
  # The associations to ideas don't reach the ones in the bin, so this clears
  # their references to the user. The bin deletes them for good later.
  before_destroy :release_deleted_ideas

  has_many :scheduled_admin_publications, class_name: 'AdminPublication', foreign_key: :scheduled_by_id, dependent: :nullify
  has_many :requested_project_reviews, class_name: 'ProjectReview', foreign_key: :requester_id, dependent: :nullify
  has_many :assigned_project_reviews, class_name: 'ProjectReview', foreign_key: :reviewer_id, dependent: :nullify
  has_many :jobs_trackers, class_name: 'Jobs::Tracker', foreign_key: :owner_id, dependent: :nullify
  has_many :invites_imports, foreign_key: :importer_id, dependent: :destroy

  self.ignored_columns += %w[custom_field_values] # backup only; the answers are the source of truth

  store_accessor :onboarding, :topics_and_areas

  validates :locale, presence: true, unless: :invite_pending?
  validates :email, uniqueness: true, allow_nil: true
  validates :email, format: { with: EMAIL_REGEX }, allow_nil: true
  validates :phone, uniqueness: true, allow_nil: true
  validate :validate_phone_format
  validate :validate_new_phone_format
  validates :new_email, format: { with: EMAIL_REGEX }, allow_nil: true
  validates :merge_target_email, format: { with: EMAIL_REGEX }, allow_nil: true
  validates :first_name, :last_name, format: { without: /@/ }, allow_nil: true
  validates :locale, inclusion: { in: proc { AppConfiguration.instance.settings('core', 'locales') } }
  validates :bio_multiloc, multiloc: { presence: false, html: true }
  validates :invite_status, inclusion: { in: INVITE_STATUSES }, allow_nil: true

  validates :onboarding, json: { schema: -> { User.onboarding_json_schema } }
  validates :early_access_opt_ins, json: { schema: -> { User.early_access_opt_ins_json_schema } },
    if: :early_access_opt_ins_changed?
  validate :validate_early_access_opt_ins_offered, if: :early_access_opt_ins_changed?
  validates :early_access_prompts, json: { schema: -> { User.early_access_prompts_json_schema } },
    if: :early_access_prompts_changed?

  validate :validate_not_duplicate_email
  validate :validate_not_duplicate_new_email
  validate :validate_can_update_email, on: :form_submission # only called if `save` is called w/ `context: :form_submission`
  validate :validate_email_domains_blacklist, if: :email_or_new_email_changed?
  validate :validate_emails_not_banned, if: :email_or_new_email_changed?

  before_destroy :remove_initiated_notifications # Must occur before has_many :notifications (see https://github.com/rails/rails/issues/5205)
  has_many :notifications, foreign_key: :recipient_id, dependent: :destroy
  has_many :unread_notifications, -> { where read_at: nil }, class_name: 'Notification', foreign_key: :recipient_id
  has_many :initiator_notifications, class_name: 'Notification', foreign_key: :initiating_user_id, dependent: :nullify

  scope :not_invited, -> { where.not(invite_status: 'pending').or(where(invite_status: nil)) }
  scope :registered, -> { where.not(registration_completed_at: nil) }
  scope :blocked, -> { where('? < block_end_at', Time.zone.now) }
  scope :not_blocked, -> { where(block_end_at: nil).or(where('? > block_end_at', Time.zone.now)) }
  scope :active, -> { registered.not_blocked }
  scope :email_bounced, -> { where.not(email_bounced_at: nil) }

  def to_token_payload
    # Converting into hours to avoid issues when crossing DST boundaries. In other words,
    # days don't always have 24 hours in timezone-aware calculations.
    token_lifetime = AppConfiguration.instance
      .settings('core', 'authentication_token_lifetime_in_days')
      .to_i * 24.hours

    {
      sub: id,
      highest_role: highest_role,
      exp: token_lifetime.from_now.to_i,
      expiry_key: token_expiry_key,
      cluster: CL2_CLUSTER,
      tenant: Tenant.current.id
    }
  end

  def self.from_token_payload(payload)
    find_by!(id: payload['sub'], token_expiry_key: payload['expiry_key'])
  end

  # We can expire a token by changing the token_expiry_key, which is checked when decoding the token in from_token_payload.
  def expire_token!
    update!(token_expiry_key: SecureRandom.hex(10))
  end

  def avatar_blank?
    avatar.file.nil?
  end

  def invite_pending?
    invite_status == 'pending'
  end

  def invite_not_pending?
    invite_status != 'pending'
  end

  def email_bounced?
    email_bounced_at.present?
  end

  def full_name
    return [first_name, last_name].compact.join(' ') unless no_name?

    anon = AnonymousNameService.new(self)
    [anon.first_name, anon.last_name].compact.join(' ')
  end

  def no_name?
    self[:last_name].blank? && self[:first_name].blank? && !invite_pending?
  end

  def early_access_tiers
    return [] unless admin?

    super_admin? ? AppConfiguration::Settings::EARLY_ACCESS_TIERS : %w[general]
  end

  # @return [Hash] the features this user may opt into, mapped to the tier they are offered in
  def offered_early_access_features
    tiers = early_access_tiers
    return {} if tiers.empty?

    config = AppConfiguration.instance
    AppConfiguration::Settings.early_access_tiers.filter_map do |name, tier|
      next if config.feature_activated_on_platform?(name)

      tier = 'general' if tier == 'internal' && config.settings(name, 'early_access_upgrade')
      [name, tier] if tiers.include?(tier)
    end.to_h
  end

  # The opt-ins that still apply: a feature can stop being offered after the user opted in.
  def early_access_overrides
    Set.new(early_access_opt_ins) & offered_early_access_features.keys
  end

  # Days to wait before inviting the user again after their first, second and third "Not now".
  # After the fourth, the invitation stops: the profile settings stay the way in.
  EARLY_ACCESS_PROMPT_DELAYS = [7, 14, 30].freeze

  # The offered features the user has not turned on whose invitation is due again.
  def early_access_prompts_due
    offered_early_access_features.keys.select do |feature|
      next false if early_access_opt_ins.include?(feature)

      prompt = early_access_prompts.fetch(feature, {})
      declines = prompt.fetch('declines', 0)
      next true if declines.zero? || prompt['last_declined_at'].blank?
      next false if declines > EARLY_ACCESS_PROMPT_DELAYS.size

      Time.zone.parse(prompt['last_declined_at']) + EARLY_ACCESS_PROMPT_DELAYS[declines - 1].days <= Time.zone.now
    end
  end

  # Records a "Not now" to the invitation to try an early access feature.
  def decline_early_access(feature)
    unless offered_early_access_features.key?(feature)
      errors.add(:early_access_prompts, 'not_offered', value: feature)
      return false
    end

    record_early_access_decline(feature)
    save
  end

  # Authenticating ALWAYS requires a non-blank password that matches the stored digest.
  # A user without a password digest (email-only, SSO or invited account) can never be
  # authenticated here, no matter what is passed in - a blank password is not a valid
  # credential and must never grant access.
  def authenticate(unencrypted_password)
    return false if password_digest.blank? || unencrypted_password.blank?
    return false unless AppConfiguration.instance.feature_activated?('password_login') || super_admin?

    BCrypt::Password.new(password_digest).is_password?(unencrypted_password) && self
  end

  # User has no password
  def no_password?
    !password_digest && !invite_pending?
  end

  def sso?
    identity_ids.present?
  end

  def blocked?
    block_end_at.present? && block_end_at > Time.zone.now
  end

  def registered?
    registration_completed_at.present?
  end

  def active?
    registered? && !blocked? && authenticated_at_least_once?
  end

  def show_public_profile?
    # Only show the public profile if the user has contributed publicly to the platform,
    # either by posting ideas or comments in phases with public participation methods,
    # or by accepting an invitation to co-sponsor a proposal.
    # This is to avoid exposing personal data of users who have not actively used the platform.
    ideas
      .joins(:ideas_phases)
      .joins(:phases)
      .exists?(ideas_phases: { phases: { participation_method: %w[ideation proposals] } }) ||
      comments.exists? ||
      cosponsorships.exists?(status: 'accepted')
  end

  def find_or_create_confirmation(association_name)
    public_send(association_name) || create_confirmation!(association_name)
  end

  # Whether a confirmation flow still has to happen. Whether it does depends
  # entirely on the user's own state, never on the confirmations row (which only
  # carries the code), so these hold even before the row is created lazily by
  # #find_or_create_confirmation.
  def confirmation_pending?(association_name)
    public_send(:"#{association_name}_pending?")
  end

  def email_confirmation_pending?
    confirmation_required?
  end

  def phone_confirmation_pending?
    phone.present? && phone_confirmed_at.nil?
  end

  def new_email_confirmation_pending?
    new_email.present?
  end

  def new_phone_confirmation_pending?
    new_phone.present?
  end

  def answer_for_code(code)
    key = CustomField.registration.find_by(code: code)&.key
    key && answer_for_key(key)
  end

  def merge_account_confirmation_pending?
    merge_target_email.present?
  end

  private

  # Concurrent requests race here; the savepoint lets the caller's transaction survive the losing insert.
  def create_confirmation!(association_name)
    transaction(requires_new: true) { public_send(:"create_#{association_name}!") }
  rescue ActiveRecord::RecordNotUnique
    association(association_name).reload
    public_send(association_name)
  end

  def validate_not_duplicate_new_email
    return unless new_email

    # If there is a validation error:
    # Rename the error from new_email to email (for some reason this is important)
    if errors.of_kind?(:new_email, :invalid)
      ErrorsService.new.remove errors, :new_email, :invalid, value: new_email
      errors.add(:email, :invalid, value: new_email)
    end

    duplicate_user = User.find_by_cimail(new_email)

    # If nobody is using this email, return
    return unless duplicate_user

    # Return if duplicate user is same as current user.
    return if duplicate_user.id == id

    errors.add(:email, :taken, value: new_email)
  end

  def normalize_phone
    normalize_phone_field(:phone)
  end

  def normalize_new_phone
    normalize_phone_field(:new_phone)
  end

  def validate_phone_format
    validate_phone_field_format(:phone)
  end

  def validate_new_phone_format
    validate_phone_field_format(:new_phone)
  end

  # Store phone numbers in canonical E.164 form so the uniqueness constraint and
  # SMS delivery operate on a single normalized representation.
  def normalize_phone_field(attribute)
    if self[attribute].blank?
      self[attribute] = nil
      return
    end

    normalized = Phonelib.parse(self[attribute]).e164.presence
    self[attribute] = normalized if normalized
  end

  def validate_phone_field_format(attribute)
    value = self[attribute]
    return if value.nil? || Phonelib.valid?(value)

    errors.add(attribute, :invalid, value: value)
  end

  def validate_not_duplicate_email
    return unless email

    duplicate_user = User.find_by_cimail(email)

    # If nobody is using this email, return
    return unless duplicate_user

    # Return if duplicate user is same as current user.
    return if duplicate_user.id == id

    errors.add(:email, :taken, value: email)
  end

  def validate_can_update_email
    return unless persisted? &&
                  (new_email_changed? || email_changed?) &&
                  email_was.present?

    # Ignore changes that only differ in letter-case (e.g. accepting an invite with
    # `small@big.com` for an address stored as `SMALL@BIG.COM`)
    return if email_changed_only_in_case? && !new_email_changed?

    if no_password? && confirmation_required # only for light registration
      # Avoid security hole where passwordless user can change when they are authenticated without confirmation
      errors.add :email, :change_not_permitted, value: email, message: 'change not permitted - user not active'
    elsif active? && email_changed? && !email_changed?(to: new_email_was)
      # When new_email is used, email can only be updated from the value in that column
      errors.add :email, :change_not_permitted, value: email, message: 'change not permitted - email not matching new email'
    end
  end

  # NOTE: registration_completed_at_changed? added to allow tests to change this date manually
  def complete_registration
    return if !authenticated_at_least_once? || invite_pending? || registration_completed_at_changed?

    self.registration_completed_at ||= Time.now
  end

  def sanitize_bio_multiloc
    service = SanitizationService.new
    self.bio_multiloc = service.sanitize_multiloc(
      bio_multiloc,
      %i[decoration link]
    )
    self.bio_multiloc = service.remove_multiloc_empty_trailing_tags(bio_multiloc)
    self.bio_multiloc = service.linkify_multiloc(bio_multiloc)
  end

  # Not a bare `full_sanitizer` pass: that entity-encodes what it keeps ("O'Brien" -> "O&#39;Brien")
  # and leaves a payload hiding behind its own encoding intact.
  def sanitize_first_name
    self.first_name = SanitizationService.new.strip_to_plain_text(first_name)
  end

  def sanitize_last_name
    self.last_name = SanitizationService.new.strip_to_plain_text(last_name)
  end

  def clear_email_bounce
    self.email_bounced_at = nil
    self.email_bounce_reason = nil
  end

  def email_or_new_email_changed?
    new_record? || email_changed? || new_email_changed?
  end

  def email_changed_only_in_case?
    email_changed? && email.present? && email_was.present? && email.casecmp?(email_was)
  end

  def validate_email_domains_blacklist
    validate_email_domain_blacklist email
    validate_email_domain_blacklist new_email
  end

  def validate_email_domain_blacklist(email_field)
    return if email_field.blank?

    domain = email_field.split('@')&.last
    return unless domain

    if EMAIL_DOMAIN_BLACKLIST.include?(domain.strip.downcase)
      field = (email_field == new_email ? :new_email : :email)

      # Mild obfuscation of error message to make a spammers life a little more difficult,
      # especially avoiding leaking info about which domains are blacklisted.
      # Error is a string, not a symbol, as it is translated on FE, not BE.
      errors.add(field, 'something_went_wrong', code: EMAIL_DOMAIN_BLOCKED_ERROR_CODE)
      Rails.logger.info "Validation error! Email domain blacklisted: #{domain}" # Clearer message in the logs
    end
  end

  def validate_emails_not_banned
    validate_email_not_banned(:email)
    validate_email_not_banned(:new_email)
  end

  def validate_email_not_banned(field)
    value = send(field)
    return if value.blank?
    return unless EmailBan.banned?(value)

    errors.add(field, 'something_went_wrong', code: EMAIL_BANNED_ERROR_CODE)
    Rails.logger.info "Validation error! Email banned: #{value.split('@')&.last}"
  end

  # Turning a feature on or off is kept for tracking. Turning it off also counts as declining
  # the invitation, so the user is not invited again right after choosing the previous version.
  def track_early_access_switches
    now = Time.zone.now.iso8601
    before = Array(early_access_opt_ins_was)

    (early_access_opt_ins - before).each do |feature|
      update_early_access_prompt(feature, 'enabled_at' => now)
    end
    (before - early_access_opt_ins).each do |feature|
      update_early_access_prompt(feature, 'turned_off_at' => now)
      record_early_access_decline(feature)
    end
  end

  def record_early_access_decline(feature)
    declines = early_access_prompts.dig(feature, 'declines') || 0
    update_early_access_prompt(feature, 'declines' => declines + 1, 'last_declined_at' => Time.zone.now.iso8601)
  end

  def update_early_access_prompt(feature, values)
    self.early_access_prompts = early_access_prompts.merge(feature => early_access_prompts.fetch(feature, {}).merge(values))
  end

  def validate_early_access_opt_ins_offered
    return unless early_access_opt_ins.is_a?(Array)

    added = early_access_opt_ins - Array(early_access_opt_ins_was)
    not_offered = added - offered_early_access_features.keys
    return if not_offered.empty?

    errors.add(:early_access_opt_ins, 'not_offered', value: not_offered)
  end

  def auto_confirm_on_invite_accept
    self.email_confirmed_at = Time.zone.now
    self.confirmation_required = false
    email_confirmation&.consume!
  end

  def remove_initiated_notifications
    initiator_notifications.each do |notification|
      unless notification.update initiating_user: nil
        notification.destroy!
      end
    end
  end

  def destroy_baskets
    baskets.each(&:destroy_or_keep!)
  end

  def release_deleted_ideas
    %i[author_id assignee_id manual_votes_last_updated_by_id].each do |column|
      Idea.deleted.where(column => id).update_all(column => nil)
    end
  end

  def authenticated_at_least_once?
    # True if user authenticated at least once,
    # either by confirming their email, by confirming their phone number,
    # or by signing in with SSO.
    # NOTE: confirmation_required is only ever written together with
    # email_confirmed_at, so it says nothing about the phone number.
    !confirmation_required? || phone_confirmed_at.present? || sso?
  end
end

User.include(IdeaAssignment::Extensions::User)
User.include(ReportBuilder::Patches::User)
User.include(BulkImportIdeas::Patches::User)
