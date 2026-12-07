# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

# The link data of a platform with Compass is the feature `compass` and its
# setting `tenant_host`. Only Go Vocal writes them. An admin of the platform
# must not be able to make or to change a link through the web API.
resource 'The feature `compass` in the web API' do
  let(:link) { { 'allowed' => true, 'enabled' => true, 'tenant_host' => 'city.compass.test' } }

  before do
    header 'Content-Type', 'application/json'
    config = AppConfiguration.instance
    config.settings['compass'] = link
    config.save!
  end

  patch 'web_api/v1/app_configuration' do
    parameter :settings, 'The settings to change', scope: :app_configuration

    context 'when the user is an admin of the platform' do
      before { admin_header_token }

      {
        'tenant_host' => 'attacker.compass.test',
        'enabled' => false,
        'allowed' => false
      }.each do |setting, value|
        example "[error] An admin changes `#{setting}` of the feature", document: false do
          do_request(app_configuration: { settings: { compass: { setting => value } } })

          assert_status 403
          expect(json_response_body.dig(:errors, :settings))
            .to include({ error: 'not_permitted', value: [['compass', setting]] })
          expect(AppConfiguration.instance.reload.settings('compass')).to eq link
        end
      end

      example '[error] An admin makes a link on a platform that has none', document: false do
        config = AppConfiguration.instance
        config.settings['compass'] = { 'allowed' => false, 'enabled' => false }
        config.save!

        do_request(app_configuration: { settings: { compass: link } })

        assert_status 403
        expect(AppConfiguration.instance.reload.settings('compass')).to eq('allowed' => false, 'enabled' => false)
      end

      example 'An admin changes another setting and the link stays', document: false do
        do_request(app_configuration: { settings: { core: { organization_name: { en: 'New name' } } } })

        assert_status 200
        expect(AppConfiguration.instance.reload.settings('compass')).to eq link
      end
    end

    # The standard rule of the settings: a super admin (an admin with an email
    # address of Go Vocal) can change each setting.
    context 'when the user is a super admin' do
      before { header_token_for create(:super_admin) }

      # The setting `caller` of an earlier version is not in the schema.
      example '[error] A super admin writes a setting that the feature does not have', document: false do
        do_request(app_configuration: { settings: { compass: { caller: 'compass:test' } } })

        assert_status 422
        expect(AppConfiguration.instance.reload.settings('compass')).to eq link
      end

      example 'A super admin changes the link', document: false do
        do_request(app_configuration: { settings: { compass: { tenant_host: 'other.compass.test' } } })

        assert_status 200
        expect(AppConfiguration.instance.reload.settings('compass', 'tenant_host')).to eq 'other.compass.test'
      end
    end

    context 'when the user is a project manager' do
      before { header_token_for create(:project_moderator) }

      example '[error] A project manager changes the link', document: false do
        do_request(app_configuration: { settings: { compass: { tenant_host: 'other.compass.test' } } })

        expect(status).to be_in([401, 403])
        expect(AppConfiguration.instance.reload.settings('compass')).to eq link
      end
    end
  end

  get 'web_api/v1/app_configuration' do
    example 'The web API does not show who the platform is linked to', document: false do
      do_request

      assert_status 200
      expect(response_data.dig(:attributes, :settings, :compass)).to eq(allowed: true, enabled: true)
      expect(response_body).not_to include('city.compass.test')
    end
  end
end
