# frozen_string_literal: true

# == Schema Information
#
# Table name: app_configurations
#
#  id                :uuid             not null, primary key
#  name              :string
#  host              :string
#  logo              :string
#  favicon           :string
#  settings          :jsonb
#  created_at        :datetime         not null
#  updated_at        :datetime         not null
#  style             :jsonb
#  platform_start_at :datetime         not null
#
class AppConfiguration < ApplicationRecord
  include StyleSettings

  # Shown as HTML in the authentication flow, to every visitor who signs in or up.
  HELPER_TEXT_SETTINGS = %w[
    enter_email_helper_text
    enter_password_helper_text
    complete_your_profile_helper_text
    custom_fields_signup_helper_text
  ].freeze
  HELPER_TEXT_SANITIZE_FEATURES = %i[decoration link embed blocks].freeze

  mount_base64_uploader :logo, LogoUploader
  mount_base64_uploader :favicon, FaviconUploader

  has_many :text_images, as: :imageable, dependent: :destroy
  accepts_nested_attributes_for :text_images

  validates :settings, presence: true, json: {
    schema: -> { AppConfiguration::Settings.json_schema }
  }

  validates :host, presence: true
  # Only on change, for the same reason as the twin check on `Tenant`: an
  # already-invalid host must not block saves that have nothing to do with it.
  validate :validate_host_format, if: :host_changed?
  validate :validate_locales, on: :update
  validate :validate_singleton, on: :create

  before_validation :validate_missing_feature_dependencies
  before_validation :add_missing_features_and_settings, on: :create
  before_validation :sanitize_helper_texts
  after_save :update_time_zone, if: :timezone_changed?

  module Settings
    extend CitizenLab::Mixins::SettingsSpecification

    def self.json_schema
      settings_schema = core_settings_json_schema.deep_dup # deep_dup to avoid modifying core schema

      extension_features_specs.each do |spec|
        settings_schema['properties'][spec.feature_name] = spec.json_schema
        settings_schema['dependencies'][spec.feature_name] = spec.dependencies if spec.dependencies.present?
      end

      settings_schema['properties'].each_value do |feature|
        feature['properties']['early_access_upgrade'] = EARLY_ACCESS_UPGRADE_SCHEMA if feature['early_access']
      end

      settings_schema.with_indifferent_access
    end

    def self.core_settings_json_schema
      return @core_settings_json_schema if @core_settings_json_schema

      schema_filepath = Rails.root.join('config/schemas/settings.schema.json.erb')
      json_schema_str = ERB.new(File.read(schema_filepath)).result(binding)
      @core_settings_json_schema = JSON.parse(json_schema_str)
    end

    def self.extension_features_specs
      extension_features_hash.values
    end

    def self.extension_features
      extension_features_hash.keys
    end

    EARLY_ACCESS_TIERS = %w[general internal].freeze

    # Lets Admin HQ offer an internal early access feature to the admins of one platform,
    # as if its tier were general. Added to every early access feature: on a general one it
    # changes nothing, but a value saved while the feature was internal must stay valid.
    EARLY_ACCESS_UPGRADE_SCHEMA = {
      'type' => 'boolean',
      'default' => false,
      'private' => true,
      'title' => 'Early access for admins',
      'description' => 'Offer this feature to the admins of this platform as early access, not only to Go Vocal staff.'
    }.freeze

    # @return [Hash{String => String}] feature name => early access tier, for every feature open to early access
    def self.early_access_tiers
      core = core_settings_json_schema['properties'].filter_map do |name, feature|
        [name, feature['early_access']] if feature['early_access']
      end
      extensions = extension_features_specs.filter_map do |spec|
        [spec.feature_name, spec.early_access] if spec.early_access
      end

      (core + extensions).to_h
    end

    # @param [CitizenLab::Mixins::FeatureSpecification] specification
    def self.add_feature(specification)
      feature_name = specification.feature_name
      if extension_features_hash.key?(feature_name)
        Rails.logger.warn(
          "Overwriting settings specification for '#{feature_name}' feature.",
          caller: caller
        )
      end

      extension_features_hash[feature_name] = specification
      nil
    end

    def self.extension_features_hash
      @extension_features_hash ||= {}
    end
    private_class_method :extension_features_hash

    def self.reset
      @extension_features_hash = {}
    end
    private_class_method :reset
  end

  class << self
    # We prevent the direct instantiation of AppConfiguration, because it is a singleton.
    private :new

    # `AppConfiguration.instance` returns a cached (memoized) version of the
    # app configuration. So, unless you know what you're doing, all operations on the
    # app configuration should be done through `AppConfiguration.instance`. For instance,
    # by default, any change made to another instance of `AppConfiguration` will not be
    # reflected in the cached version. To decrease the risk associated with this, we make
    # some methods private. Ideally, `find` should also be private, but it is used when
    # deserializing Que-job arguments that refer to ActiveRecord objects.
    private(
      :find_by, :find_by!, :find_or_create_by, :find_or_create_by!,
      :first, :first!,
      :last, :last!,
      :update, :update!
    )

    def instance
      Current.app_configuration
    end

    def timezone
      timezone_str = instance.settings.dig('core', 'timezone')
      return nil unless timezone_str

      ActiveSupport::TimeZone[timezone_str] or raise KeyError, timezone_str
    end
  end

  # @return [AppConfiguration] self
  def cleanup_settings
    ss = SettingsService.new
    schema = Settings.json_schema
    self.settings = ss.remove_additional_features(settings, schema)
    self.settings = ss.remove_additional_settings(settings, schema)
    self.settings = ss.add_missing_features(settings, schema)
    self.settings = ss.add_missing_settings(settings, schema)
    self
  end

  def add_missing_features_and_settings
    ss = SettingsService.new
    schema = Settings.json_schema
    self.settings = ss.add_missing_features(settings, schema)
    self.settings = ss.add_missing_settings(settings, schema)
  end

  def feature_activated?(setting_name)
    return true if Current.early_access_overrides.include?(setting_name)

    feature_activated_on_platform?(setting_name)
  end

  def feature_activated_on_platform?(setting_name)
    settings[setting_name]&.values_at('enabled', 'allowed')&.all?
  end

  def closest_locale_to(locale)
    locale = locale.to_s
    locales = settings.dig('core', 'locales') || []
    locales.any? { |l| l.include?(locale) } ? locales.find { |l| l.include?(locale) } : locales.first
  end

  def public_settings
    overrides = Current.early_access_overrides
    return base_public_settings if overrides.empty?

    base_public_settings.deep_dup.tap do |res|
      overrides.each do |feature|
        res[feature] = (res[feature] || {}).merge('allowed' => true, 'enabled' => true)
      end
    end
  end

  def location
    longitude = settings.dig('maps', 'map_center', 'long')
    latitude = settings.dig('maps', 'map_center', 'lat')
    RGeo::Geographic.spherical_factory(srid: 4326).point(longitude, latitude)
  end

  def configuration
    Rails.logger.warn('Calling +configuration+ on an AppConfiguration', caller: caller)
    self
  end

  def settings(*path)
    value = read_attribute(:settings)
    path.blank? ? value : value.dig(*path)
  end

  def base_frontend_uri
    base_uri(ENV['BASE_DEV_URI'].presence || 'http://localhost:3000')
  end

  def base_backend_uri
    base_uri(ENV['BASE_DEV_URI'].presence || 'http://localhost:4000')
  end

  def base_asset_host_uri
    if Rails.env.development? && ENV['USE_AWS_S3_IN_DEV'] == 'true'
      Aws::S3::Bucket.new(ENV.fetch('AWS_S3_BUCKET'), client: Aws::S3::Client.new).url
    else
      # ASSET_HOST_URI env var can be used for:
      # - e2e tests (see e2e/docker-compose.yml)
      # - demos on ngrok/localtunnel
      #   run `lt --port 3000 --subdomain local-env` and set `ASSET_HOST_URI=https://local-env.loca.lt/`
      # - in rake tasks that need to download images. Set `ASSET_HOST_URI=http://cl-back-web:4000/`

      # localhost:3000 works (webpack proxies requests to localhost:4000)
      # using the app from the browser, but localhost:4000 is a better default
      # because it's more universal:
      # it works both in the browser and in the BE code that runs in cl-back-web container.
      # Code in other containers (e.g. cl-que, which applies project templates and copies
      # their images) cannot reach localhost:4000. In Docker, downloads from localhost go to
      # DOCKER_BACKEND_HOST instead (see config/initializers/carrierwave.rb).
      base_uri(ENV.fetch('ASSET_HOST_URI', 'http://localhost:4000'))
    end
  end

  def lifecycle_stage
    settings.dig('core', 'lifecycle_stage')
  end

  def active?
    lifecycle_stage == 'active'
  end

  def churned?
    lifecycle_stage == 'churned'
  end

  # On unless explicitly turned off.
  def private_attributes_in_export?
    settings.dig('core', 'private_attributes_in_export') != false
  end

  private

  def base_public_settings
    @base_public_settings ||= SettingsService.new.format_for_front_end(settings, Settings.json_schema)
  end

  def timezone_changed?
    saved_change_to_settings? &&
      settings.dig('core', 'timezone') != settings_before_last_save&.dig('core', 'timezone')
  end

  def update_time_zone
    Time.zone = self.class.timezone # if nil, Time.zone is set to UTC.
  rescue StandardError
    Time.zone = ActiveSupport::TimeZone['UTC']
  end

  def base_uri(development_uri)
    return development_uri if Rails.env.development?

    transport = Rails.env.test? ? 'http' : 'https'
    "#{transport}://#{host}"
  end

  def sanitize_helper_texts
    core = settings&.dig('core')
    # Without a host, the record fails the host validation anyway.
    return if !core.is_a?(Hash) || host.blank?

    service = SanitizationService.new
    sanitized = HELPER_TEXT_SETTINGS.each_with_object({}) do |name, result|
      # Any other shape is left to the schema validation, which rejects it.
      next unless core[name].is_a?(Hash) && core[name].values.all?(String)

      multiloc = service.remove_multiloc_hidden_elements(core[name])
      multiloc = service.sanitize_multiloc(multiloc, HELPER_TEXT_SANITIZE_FEATURES, host: host)
      # Admins edit these texts in a plain text field, where an escaped `&` would show as `&amp;`.
      # Unescaping it is safe: it never brings back a `<`, `>` or quote.
      result[name] = multiloc.transform_values { |html| html.gsub('&amp;', '&') }
    end
    return if sanitized.empty?

    self.settings = settings.merge('core' => core.merge(sanitized))
  end

  def validate_missing_feature_dependencies
    missing_dependencies = SettingsService.new.missing_dependencies(settings, Settings.json_schema)
    return if missing_dependencies.empty?

    errors.add(:settings, "has unactive features that other features are depending on: #{missing_dependencies}")
  end

  def validate_locales
    missing_locales = User.where.not(locale: settings('core', 'locales')).pluck(:locale).uniq
    return if missing_locales.blank?

    errors.add(:settings, "is missing locales that are still used by some users: #{missing_locales}")
  end

  def validate_host_format
    return if host == 'localhost'

    return unless host.exclude?('.') || host.include?(' ') || host.include?('_') || (host =~ /[A-Z]/)

    errors.add(
      :host,
      :invalid_format,
      message: 'The chosen host does not have a valid format'
    )
  end

  def validate_singleton
    errors.add(:base, 'there can be only one instance of AppConfiguration') if AppConfiguration.count.positive?
  end
end

AppConfiguration.include(MultiTenancy::Extensions::AppConfiguration)
