# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'AppConfigurations' do
  explanation 'AppConfigurations store the global settings of the application.'

  before do
    admin_header_token
    header 'Content-Type', 'application/json'
  end

  get 'web_api/v1/app_configuration' do
    AppConfiguration::Settings.json_schema['properties'].each do |feature, feature_descriptor|
      parameter :allowed, "Does the commercial plan allow #{feature}", scope: [:app_configuration, :settings, feature]
      parameter :enabled, "Is #{feature} enabled", scope: ['settings', feature]

      feature_descriptor['properties'].without('allowed', 'enabled').each do |setting, setting_descriptor|
        field_description = "#{setting_descriptor['description']}. Type: #{setting_descriptor['type']}"
        response_field setting, field_description, scope: [:settings, feature]
      end
    end

    with_options scope: :style do
      AppConfiguration.available_style_attributes.each do |attr|
        response_field attr[:name], attr[:description]
      end
    end

    example_request 'Get the current configuration' do
      assert_status 200
      json_response = json_parse(response_body)
      expect(json_response.with_indifferent_access.dig(:data, :attributes, :host)).to eq 'example.org'
      expect(json_response.with_indifferent_access.dig(:data, :attributes, :style)).to eq({})
      expect(json_response.with_indifferent_access.dig(:data, :attributes, :created_at))
        .to eq(AppConfiguration.instance.created_at.iso8601(3))
    end
  end

  context 'with a feature in early access, off for the tenant' do
    let(:feature) { 'spaces' }
    let(:admin) { create(:admin) }

    before do
      allow(AppConfiguration::Settings).to receive(:early_access_tiers).and_return({ feature => 'general' })
      config = AppConfiguration.instance
      config.settings[feature] = { 'allowed' => false, 'enabled' => false }
      config.save!
      header_token_for admin
    end

    get 'web_api/v1/app_configuration' do
      example 'Reports the feature as on for the admin who opted into it' do
        admin.update!(early_access_opt_ins: [feature])
        do_request

        assert_status 200
        expect(response_data.dig(:attributes, :settings, feature.to_sym))
          .to include(allowed: true, enabled: true)
      end

      example 'Reports the feature as off for an admin who did not', document: false do
        do_request

        assert_status 200
        expect(response_data.dig(:attributes, :settings, feature.to_sym))
          .to include(allowed: false, enabled: false)
      end
    end

    patch 'web_api/v1/app_configuration' do
      example '[error] Change a feature the admin only sees through early access', document: false do
        admin.update!(early_access_opt_ins: [feature])
        do_request(app_configuration: { settings: { feature => { enabled: true } } })

        assert_status 422
        expect(json_parse(response_body).dig(:errors, :settings))
          .to include({ error: 'early_access_override', value: [feature] })
        expect(AppConfiguration.instance.reload.settings(feature))
          .to include('allowed' => false, 'enabled' => false)
      end

      example 'Change other settings while opted into early access', document: false do
        admin.update!(early_access_opt_ins: [feature])
        do_request(app_configuration: { settings: { core: { organization_name: { 'en' => 'Early town' } } } })

        assert_status 200
        expect(AppConfiguration.instance.reload.settings('core', 'organization_name', 'en')).to eq 'Early town'
      end
    end
  end

  patch 'web_api/v1/app_configuration' do
    with_options scope: :app_configuration do
      parameter :logo, 'Base64 encoded logo'
      parameter :favicon, 'Base64 encoded favicon'

      # Settings parameters
      parameter :settings, <<~DESC, extra: ''
        The changes to the settings object. This will be merged with the
        existing settings. Arrays will not be merged, but override their
        values.
      DESC

      AppConfiguration::Settings.json_schema['properties'].each do |feature, feature_descriptor|
        parameter :allowed, "Does the commercial plan allow #{feature}", scope: [:app_configuration, :settings, feature]
        parameter :enabled, "Is #{feature} enabled", scope: [:app_configuration, :settings, feature]
        feature_descriptor['properties'].without('allowed', 'enabled').each do |setting, setting_descriptor|
          parameter_description = "#{setting_descriptor['description']}. Type: #{setting_descriptor['type']}"
          parameter setting, parameter_description, scope: [:app_configuration, :settings, feature]
        end
      end

      # Style parameters
      parameter :style, <<~DESC, extra: ''
        The changes to the style object. This will be merged with the existing
        style. Arrays will not be merged, but override their values.
      DESC

      AppConfiguration.style_json_schema['properties'].each do |style, style_descriptor|
        parameter_description = "#{style_descriptor['description']}. Type: #{style_descriptor['type']}"
        parameter style, parameter_description, scope: %i[app_configuration style]
      end
    end

    ValidationErrorHelper.new.error_fields(self, AppConfiguration)

    let(:logo) { png_image_as_base64 'logo.png' }
    let(:favicon) { png_image_as_base64 'favicon.png' }
    let(:style) { { navbarTextColor: '#db2577' } }
    let(:organization_name) do
      {
        'en' => 'TestTown',
        'nl-BE' => 'TestTown',
        'fr-FR' => 'TestTown'
      }
    end

    example_request 'Update the app configuration' do
      assert_status 200

      json_response = json_parse(response_body)
      expect(json_response.dig(:data, :attributes, :settings, :core, :organization_name, :en)).to eq 'TestTown'
      expect(json_response.dig(:data, :attributes, :favicon)).to be_present
      expect(json_response.dig(:data, :attributes, :style, :navbarTextColor)).to eq '#db2577'
    end

    describe 'settings the schema rejects' do
      using RSpec::Parameterized::TableSyntax

      before { header_token_for create(:super_admin) }

      where(:rejected, :settings) do
        'an unsupported feature'             | { 'gibberish_feature' => { 'setting1' => 'fake' } }
        'an unsupported setting'             | { 'core' => { 'fake_setting' => 'should_fail' } }
        'a widget theme that does not exist' | { 'themed_widgets' => { 'widget_theme' => 'brutalist' } }
        'a retired widget theme'             | { 'themed_widgets' => { 'widget_theme' => 'magazine' } }
      end

      with_them do
        example '[error] Updating the configuration fails', document: false do
          do_request
          assert_status 422
          json_response = json_parse(response_body)
          expect(json_response.dig(:errors, :settings)).to be_present
        end
      end
    end

    describe 'settings that only super admins may change' do
      example '[error] An admin changes a setting only super admins may change', document: false do
        do_request(app_configuration: { settings: { core: { lifecycle_stage: 'churned' } } })

        assert_status 403
        expect(json_parse(response_body).dig(:errors, :settings))
          .to include({ error: 'not_permitted', value: [%w[core lifecycle_stage]] })
        expect(AppConfiguration.instance.reload.lifecycle_stage).to eq 'active'
      end

      example '[error] An admin adds an unsupported setting', document: false do
        do_request(app_configuration: { settings: { core: { fake_setting: 'should_fail' } } })

        assert_status 403
        expect(json_parse(response_body).dig(:errors, :settings))
          .to include({ error: 'not_permitted', value: [%w[core fake_setting]] })
      end

      example '[error] An admin removes the logo along with a setting only super admins may change', document: false do
        configuration = AppConfiguration.instance
        configuration.update(logo: Rails.root.join('spec/fixtures/logo.png').open)
        do_request(app_configuration: { logo: nil, settings: { core: { lifecycle_stage: 'churned' } } })

        assert_status 403
        expect(configuration.reload.logo.file.exists?).to be true
      end

      example 'An admin sends back the whole core settings with one allowed change', document: false do
        core = AppConfiguration.instance.settings('core').merge('organization_name' => { 'en' => 'Echo town' })
        do_request(app_configuration: { settings: { core: core } })

        assert_status 200
        expect(AppConfiguration.instance.reload.settings('core', 'organization_name', 'en')).to eq 'Echo town'
      end

      example 'A super admin changes a setting only super admins may change', document: false do
        header_token_for create(:super_admin)
        do_request(app_configuration: { settings: { core: { lifecycle_stage: 'churned' } } })

        assert_status 200
        expect(AppConfiguration.instance.reload.lifecycle_stage).to eq 'churned'
      end
    end

    example 'An admin changes the widget theme', document: false do
      SettingsService.new.activate_feature!('themed_widgets')
      do_request(app_configuration: { settings: { themed_widgets: { widget_theme: 'calm' } } })

      assert_status 200
      expect(AppConfiguration.instance.reload.settings('themed_widgets', 'widget_theme')).to eq 'calm'
    end

    example 'An admin saves a helper text with unsafe HTML', document: false do
      helper_text = { 'en' => '<b>Welcome</b><img src="x" onerror="alert(1)"><style>body{display:none}</style>' }
      do_request(app_configuration: { settings: { core: { enter_email_helper_text: helper_text } } })

      assert_status 200
      expect(json_parse(response_body).dig(:data, :attributes, :settings, :core, :enter_email_helper_text, :en))
        .to eq '<b>Welcome</b>'
      expect(AppConfiguration.instance.reload.settings('core', 'enter_email_helper_text', 'en')).to eq '<b>Welcome</b>'
    end

    example '[error] An admin saves a helper text that is not text', document: false do
      do_request(app_configuration: { settings: { core: { enter_email_helper_text: { en: ['<b>Welcome</b>'] } } } })

      assert_status 422
      expect(json_parse(response_body).dig(:errors, :settings)).to be_present
    end

    describe do
      example 'The logo can be removed' do
        configuration = AppConfiguration.instance
        configuration.update(logo: Rails.root.join('spec/fixtures/logo.png').open)
        expect(configuration.reload.logo_url).to be_present
        do_request app_configuration: { logo: nil }
        expect(configuration.reload.logo_url).to be_nil
      end
    end

    describe do
      example 'The favicon can be removed' do
        configuration = AppConfiguration.instance
        configuration.update(favicon: Rails.root.join('spec/fixtures/favicon.png').open)
        expect(configuration.reload.favicon_url).to be_present
        do_request app_configuration: { favicon: nil }
        expect(configuration.reload.favicon_url).to be_nil
      end
    end
  end

  # Declares only the image parameters, so the request carries no settings at all.
  patch 'web_api/v1/app_configuration' do
    with_options scope: :app_configuration do
      parameter :logo, 'Base64 encoded logo'
      parameter :favicon, 'Base64 encoded favicon'
    end

    describe 'uploading a single image' do
      where(image: %w[favicon logo])

      with_them do
        example 'An admin uploads only this image', document: false do
          do_request(app_configuration: { image => png_image_as_base64("#{image}.png") })

          assert_status 200
          expect(AppConfiguration.instance.reload.public_send(:"#{image}_url")).to be_present
        end
      end
    end
  end
end
