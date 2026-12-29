# frozen_string_literal: true

# == Schema Information
#
# Table name: public.tenants
#
#  id                              :uuid             not null, primary key
#  name                            :string
#  host                            :string
#  settings                        :jsonb
#  created_at                      :datetime         not null
#  updated_at                      :datetime         not null
#  logo                            :string
#  favicon                         :string
#  style                           :jsonb
#  deleted_at                      :datetime
#  creation_finalized_at           :datetime
#  template_application_started_at :datetime
#
# Indexes
#
#  index_tenants_on_creation_finalized_at  (creation_finalized_at)
#  index_tenants_on_deleted_at             (deleted_at)
#  index_tenants_on_host                   (host)
#
class Tenant < ApplicationRecord
  attr_accessor :config_sync_enabled

  validates :name, :host, presence: true
  validates :host, uniqueness: true, exclusion: { in: %w[schema-migrations public] }
  # Only on change: the format belongs to the act of setting the host. Re-checking a persisted
  # one means a single bad row — from a path that bypassed the model, such as the clone's raw
  # INSERT — blocks every unrelated save, including its own soft-delete and any rake task that
  # iterates tenants. `host_changed?` is true on create, so new and edited hosts are unaffected.
  validates :host, host_format: true, if: :host_changed?

  after_initialize :custom_initialization
  after_create :create_apartment_tenant

  after_update :update_tenant_schema, if: :saved_change_to_host?
  after_update :update_app_configuration, if: :config_sync_enabled
  after_destroy :delete_apartment_tenant
  after_destroy :delete_que_jobs

  scope :deleted, -> { where.not(deleted_at: nil) }
  scope :not_deleted, -> { where(deleted_at: nil) }
  scope :creation_finalized, -> { not_deleted.where.not(creation_finalized_at: nil) } # Use safe_switch_each instead
  scope :churned, -> { with_lifecycle('churned') }
  scope :with_lifecycle, lambda { |lifecycle|
    ids = AppConfiguration
      .from_tenants(self)
      .select { |config| config.settings('core', 'lifecycle_stage') == lifecycle }
      .pluck(:id)

    # We can use app configuration ids to query tenants because tenants and
    # app configurations share the same ids.
    where(id: ids)
  }

  delegate :active?, :churned?, to: :configuration

  class << self
    def schema_name_to_host(schema_name)
      schema_name&.tr('_', '.')
    end

    def host_to_schema_name(host)
      host&.tr('.', '_')
    end

    def by_schema_name!(schema_name)
      host = schema_name_to_host(schema_name)
      find_by!(host: host)
    end

    # Reorder tenants by most important tenants (active) first.
    #
    # The order is a convenience, so a tenant that cannot be placed in it goes to the back rather
    # than taking the whole list down with it, as an unranked one used to: `from_tenants` reads
    # app_configurations out of every schema at once, and returns nothing for a tenant missing one.
    def prioritize(tenants)
      priority_order = %w[active trial demo expired_trial churned not_applicable]
      tenants = tenants_with_schema(tenants)
      tenant_lifecycles = AppConfiguration.from_tenants(tenants).map do |config|
        { id: config[:id], lifecycle_stage: config[:settings]['core']['lifecycle_stage'] }
      end
      ordered_tenants = tenant_lifecycles.sort_by do |tenant|
        priority_order.index(tenant[:lifecycle_stage]) || priority_order.size
      end
      ordered_ids = ordered_tenants.pluck(:id)
      tenants.sort_by { |tenant| ordered_ids.index(tenant[:id]) || ordered_ids.size }
    end

    # Tenants whose schema exists, in one query rather than one per tenant. A tenant without one
    # can be neither read from nor switched into.
    def tenants_with_schema(tenants)
      schema_names = connection.select_values('SELECT nspname FROM pg_namespace').to_set
      tenants.select { |tenant| schema_names.include?(tenant.schema_name) }
    end

    # `host` (one or several) narrows whichever scope is in play, which `scope` cannot: passing a
    # scope replaces the default, dropping the guarantees it carries.
    def safe_switch_each(scope: nil, host: nil)
      scope ||= creation_finalized
      scope = scope.where(host: host) if host
      prioritize(scope).each do |tenant|
        next if !Tenant.exists?(id: tenant.id)

        tenant.switch do
          yield tenant
        end
      end
    end
  end

  def self.current
    Current.tenant
  end

  def self.safe_current
    Current.tenant
  rescue ActiveRecord::RecordNotFound
    nil
  end

  def self.settings(*path)
    ErrorReporter.report_msg('Tenant::settings is deprecated. Use AppConfiguration#settings instead.')
    AppConfiguration.instance.settings(*path)
  end

  def settings
    ErrorReporter.report_msg('Tenant#settings is deprecated. Use AppConfiguration#settings instead.')
    AppConfiguration.instance.settings
  end

  def custom_initialization
    @config_sync_enabled = true
  end

  def without_config_sync
    self.config_sync_enabled = false
    yield self
  ensure
    self.config_sync_enabled = true
  end

  # @return [String, nil] +nil+ if the tenant has not been persisted yet.
  #   Otherwise, the name of the corresponding PG schema.
  def schema_name
    # The reason for using `host_was` and not `host` is
    # because the schema name would be wrong when updating
    # the tenant's host. `host_was` should always
    # correspond to the value as it currently is in the
    # database.
    Tenant.host_to_schema_name(host_was)
  end

  # Returns the app configuration of the tenant.
  #   config = tenant.configuration
  # If the optional code block is specified, it will be run in the context of
  # the tenant and the result returned. This is particularly suitable for
  # modifying the configuration. (Otherwise, there is no guarantee that any
  # modifications made to the returned object are run in the context of the
  # tenant).
  #   tenant.configuration do |config|
  #     config.update(...)
  #   end
  #
  # @return [AppConfiguration, Object]
  def configuration
    switch do
      app_config = AppConfiguration.instance
      block_given? ? (yield app_config) : app_config
    end
  end

  def switch(&)
    raise Apartment::TenantNotFound unless schema_name

    Apartment::Tenant.switch(schema_name, &)
  end

  def switch!
    raise Apartment::TenantNotFound unless schema_name

    Apartment::Tenant.switch!(schema_name)
  end

  def self.switch_to(host_name)
    find_by!(host: host_name).switch!
  end

  def changed_lifecycle_stage?
    return false unless settings_previously_changed?

    lifecycle_change_diff.uniq.size > 1
  end

  def lifecycle_change_diff
    settings_previous_change.map { |s| s&.dig('core', 'lifecycle_stage') }
  end

  def deleted?
    !!deleted_at
  end

  private

  def update_app_configuration
    switch do
      config = AppConfiguration.instance
      tenant = Tenant.current
      attrs_delta = attributes_delta(tenant, config)

      return if attrs_delta.blank?

      config.attributes = attrs_delta
      config.without_tenant_sync(&:save)
    end
  end

  def attributes_delta(new_obj, old_obj)
    common_attrs = %w[id host name created_at updated_at]
    new_attributes = new_obj.attributes
    old_attributes = old_obj.attributes

    new_attributes
      .slice(*common_attrs)
      .reject { |key, new_value| new_value == old_attributes[key] }
  end

  def create_apartment_tenant
    Apartment::Tenant.create(safe_schema_name)
  end

  def delete_apartment_tenant
    Apartment::Tenant.drop(safe_schema_name)
  end

  # Apartment puts the name between double quotes in `CREATE SCHEMA` and `DROP SCHEMA`, but does
  # not escape it. The host validation does not protect a host that was written with raw SQL.
  def safe_schema_name
    raise ArgumentError, "Unsafe schema name for tenant #{id}" if schema_name.include?('"')

    schema_name
  end

  # Jobs are stored in the shared +public.que_jobs+ table and only reference their tenant
  # by schema name. Once the schema is gone, a job left behind can no longer do anything
  # but fail and retry until it expires, so its rows are removed along with the schema.
  def delete_que_jobs
    QueJob.all_by_tenant_schema_name(schema_name).delete_all
  end

  def update_tenant_schema
    old_schema = saved_change_to_host.first.tr('.', '_')
    new_schema = schema_name
    connection = ActiveRecord::Base.connection
    connection.execute(
      "ALTER SCHEMA #{connection.quote_column_name(old_schema)} RENAME TO #{connection.quote_column_name(new_schema)}"
    )
    # If we were in the apartment of the altered tenant, we switch to the new schema.
    Apartment::Tenant.switch!(new_schema) if old_schema == Apartment::Tenant.current
  end
end
