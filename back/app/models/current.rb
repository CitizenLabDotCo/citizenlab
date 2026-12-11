# frozen_string_literal: true

class Current < ActiveSupport::CurrentAttributes
  attribute :tenant, :app_configuration
  attribute :location_headers
  # The request's IP and user agent, read by DeviceTrackableParticipation.
  attribute :remote_ip, :user_agent
  # Whether this runs in a web request, and its signed-in user. Read by
  # ParticipationTrackingService.
  attribute :web_request, :request_user_id

  # Request origin ('mcp' or 'ai_assistant' during a tool run, 'admin_api' during a call
  # to /admin_api/v2, else nil). Read by LogActivityJob and ParticipationTrackingService.
  attribute :activity_channel

  # Per-request cache of the global 'visiting' permission, which every inherited
  # permission is resolved from. See Permissions::PermissionInheritanceService.
  attribute :global_visiting_permission

  # Features switched on for the current user only, on top of the tenant settings. Set
  # per request by ApplicationController. Queued jobs run in a worker where this is not
  # set, so they only see the tenant settings. Pass the user to the job if it must
  # behave like the request did.
  attribute :early_access_overrides

  private :tenant=, :app_configuration=

  NO_EARLY_ACCESS_OVERRIDES = Set.new.freeze

  def early_access_overrides
    super || NO_EARLY_ACCESS_OVERRIDES
  end

  def app_configuration
    super or (cache_tenant and super)
  end

  def tenant
    super or (cache_tenant and super)
  end

  def reset_tenant
    self.tenant = nil
    self.app_configuration = nil
    self.global_visiting_permission = nil
    self.early_access_overrides = nil
  end

  # This attribute is used to globally disable some model validations and callbacks that
  # are causing issues when loading tenant templates. For instance:
  # - Checking for the presence of an uploaded file in a validation triggers the
  #   download of the file from the remote storage, which we want to avoid for
  #   performance reasons.
  # - Some models reference each other and require the other model to exist to be valid.
  #   Normally, they are created together (e.g., with nested attributes), but this is
  #   not something that can be easily done when loading tenant templates.
  # For more examples, check the usages of `Current.loading_tenant_template`.
  attribute :loading_tenant_template

  private

  def cache_tenant
    self.tenant = Tenant.by_schema_name!(Apartment::Tenant.current)
    self.app_configuration = AppConfiguration.send(:first!)
  rescue StandardError
    # Making sure the tenant is not partially cached if an error occurs.
    reset_tenant
    raise
  end
end
