# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'V2 Link', admin_api: true do
  explanation <<~TEXT
    The routes below `/admin_api/v2` are for other Go Vocal services. A call has a
    service token in the header `Authorization: Bearer <token>`: a JWT, signed with
    ES256 by a caller that is in the registry of the cluster. The tenant comes from
    the claim `tenant` of the token, never from a parameter or a header.
  TEXT

  header 'Authorization', :authorization

  let(:compass) { add_service_caller(name: 'compass:test', scopes: %w[link], tenants: 'linked') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:authorization) { "Bearer #{service_token(compass, tenant: tenant.id, sub: compass_host)}" }

  before { link_tenant_to(compass, tenant_host: compass_host) }

  # @param states [Hash] feature name => active or not
  def switch_features(states)
    config = AppConfiguration.instance
    states.each do |feature, active|
      config.settings[feature] = (config.settings[feature] || {}).merge('allowed' => true, 'enabled' => active)
    end
    config.save!
  end

  get 'admin_api/v2/link' do
    response_field :id, 'The id of the tenant', scope: :tenant
    response_field :host, 'The host of the platform', scope: :tenant
    response_field :name, 'The name of the tenant', scope: :tenant
    response_field :locales, 'The locales of the platform', scope: :tenant
    response_field :lifecycle_stage, 'The lifecycle stage of the tenant', scope: :tenant
    response_field :community_monitor, 'True when the community monitor is active', scope: :features
    response_field :participation_methods, 'The participation methods that the tenant can use for a phase'

    # Not in the published API docs: they are public, and this API is for our own services.
    example 'The link handshake: the tenant of the token and what it can do', document: false do
      switch_features(
        'community_monitor' => true, 'polls' => true, 'surveys' => false,
        'common_ground' => false, 'konveio_document_annotation' => false
      )

      do_request

      assert_status 200
      expect(response_headers['Cache-Control']).to eq 'no-store'
      expect(json_response_body).to eq(
        tenant: {
          id: tenant.id,
          host: 'example.org',
          name: tenant.name,
          locales: AppConfiguration.instance.settings('core', 'locales'),
          lifecycle_stage: 'active'
        },
        features: { community_monitor: true },
        participation_methods: %w[ideation information native_survey poll proposals volunteering voting]
      )
    end

    example 'The features of the tenant decide the participation methods', document: false do
      switch_features('common_ground' => true, 'konveio_document_annotation' => true, 'polls' => true, 'surveys' => true)
      do_request
      expect(json_response_body[:participation_methods]).to eq %w[
        common_ground document_annotation ideation information native_survey poll proposals survey volunteering voting
      ]

      switch_features('common_ground' => false, 'konveio_document_annotation' => false, 'polls' => false, 'surveys' => false)
      do_request
      expect(json_response_body[:participation_methods]).to eq %w[
        ideation information native_survey proposals volunteering voting
      ]
    end

    example 'A feature that is enabled and not allowed gives no participation method', document: false do
      switch_features('common_ground' => false, 'konveio_document_annotation' => false, 'surveys' => false)
      config = AppConfiguration.instance
      config.settings['polls'] = config.settings['polls'].merge('allowed' => false, 'enabled' => true)
      config.save!

      do_request

      assert_status 200
      expect(json_response_body[:participation_methods]).not_to include('poll')
    end

    example 'The community monitor is not a participation method of the link', document: false do
      switch_features('community_monitor' => false)

      do_request

      assert_status 200
      expect(json_response_body[:participation_methods]).not_to include('community_monitor_survey')
      expect(json_response_body[:features]).to eq(community_monitor: false)
    end

    example 'Each participation method of a phase is in a list of the link', document: false do
      controller = AdminApi::V2::LinksController
      known = controller::UNGATED_METHODS + controller::GATED_METHODS.keys + controller::EXCLUDED_METHODS

      # A new participation method needs a decision: can a linked service use it?
      expect(known).to match_array(Phase::PARTICIPATION_METHODS)
    end

    example '[error] A tenant that is not linked', document: false do
      SettingsService.new.deactivate_feature!('compass')

      do_request

      assert_status 403
      expect(json_response_body).to eq(error: { code: 'tenant_not_linked' })
    end

    example '[error] No token', document: false do
      header 'Authorization', nil

      do_request

      assert_status 401
      expect(json_response_body).to eq(error: { code: 'invalid_token' })
    end
  end
end
