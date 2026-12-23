# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Id methods' do
  explanation 'Id methods are the methods for people to either login/signup (authentication), prove their identity (verification) or both.'

  before do
    header 'Content-Type', 'application/json'
    create(:custom_field_gender)
    create(:custom_field_birthyear)
    allow_test_id_methods
    configuration = AppConfiguration.instance
    configuration.settings['id_config'] = {
      allowed: true,
      enabled: true,
      id_methods: [
        {
          name: 'cow',
          api_username: 'fake_username',
          api_password: 'fake_password',
          rut_empresa: 'fake_rut_empresa'
        },
        {
          name: 'id_card_lookup',
          ui_method_name: 'By social security number',
          card_id: 'Social security number',
          card_id_placeholder: 'xx-xxxxx-xx',
          card_id_tooltip: 'You can find this number on you card. We just check, we don\'t store it',
          explainer_image_url: 'https://some.fake/image.png'
        },
        {
          name: 'fake_sso',
          enabled_for_verified_actions: true
        }
      ]
    }
    configuration.save!
  end

  get 'web_api/v1/id_methods' do
    with_options scope: :page do
      parameter :number, 'Page number'
      parameter :size, 'Number of id methods per page'
    end

    example_request 'Lists all active id methods' do
      expect(status).to eq(200)
      expect(response_data.length).to eq 3
      expect(response_data[0]).to eq(
        {
          id: '7ccd453d-0eaf-412a-94a2-ae703b1b3e3f',
          type: 'id_method',
          attributes: {
            name: 'cow',
            authentication_method: false,
            verification_method: true,
            prompt_verification: true,
            method_metadata: {
              allowed_for_verified_actions: false,
              locked_attributes: [],
              locked_custom_fields: [],
              name: 'cow',
              other_attributes: [],
              other_custom_fields: [],
              confirmed_email_always_present: false
            }
          }
        }
      )
      expect(response_data[1]).to eq(
        {
          id: '8bb00a8d-26a5-4e00-866d-36e23986d441',
          type: 'id_method',
          attributes: {
            name: 'fake_sso',
            authentication_method: true,
            verification_method: true,
            prompt_verification: true,
            method_metadata: {
              allowed_for_verified_actions: true,
              name: 'Fake SSO',
              locked_attributes: [
                { en: 'First name(s)', 'fr-FR': 'Prénom(s)', 'nl-NL': 'Voornamen' },
                { en: 'Last name', 'fr-FR': 'Nom de famille', 'nl-NL': 'Achternaam' }
              ],
              other_attributes: [
                { en: 'Email', 'fr-FR': 'E-mail', 'nl-NL': 'E-mail' }
              ],
              locked_custom_fields: [
                { en: 'gender' }, { en: 'birthyear' }
              ],
              other_custom_fields: [],
              confirmed_email_always_present: false
            }
          }
        }
      )
      expect(response_data[2]).to eq(
        {
          id: '516e134d-e22b-4386-a783-0db4c2708256',
          type: 'id_method',
          attributes: {
            card_id: 'Social security number',
            card_id_placeholder: 'xx-xxxxx-xx',
            card_id_tooltip: "You can find this number on you card. We just check, we don't store it",
            explainer_image_url: 'https://some.fake/image.png',
            authentication_method: false,
            verification_method: true,
            prompt_verification: true,
            method_metadata: {
              allowed_for_verified_actions: false,
              locked_attributes: [],
              locked_custom_fields: [],
              name: 'id_card_lookup',
              other_attributes: [],
              other_custom_fields: [],
              confirmed_email_always_present: false
            },
            name: 'id_card_lookup',
            ui_method_name: 'By social security number'
          }
        }
      )
    end

    context 'when methods are set to only show for verification' do
      before do
        configuration = AppConfiguration.instance
        configuration.settings['id_config']['id_methods'] = [
          { name: 'nemlog_in', only_show_for_verification: true },
          { name: 'criipto', only_show_for_verification: true }
        ]
        configuration.save!
      end

      example 'Exposes only_show_for_verification for NemLog-in and Criipto' do
        do_request
        expect(status).to eq(200)
        attributes_by_name = response_data.to_h { |method| [method[:attributes][:name], method[:attributes]] }
        expect(attributes_by_name['nemlog_in'][:only_show_for_verification]).to be true
        expect(attributes_by_name['criipto'][:only_show_for_verification]).to be true
      end
    end

    context 'when a method can only be used by employees' do
      before do
        configuration = AppConfiguration.instance
        configuration.settings['id_config']['id_methods'] = [{ name: 'etat_lu' }]
        configuration.save!
      end

      example 'Does not prompt users to verify with the method' do
        do_request
        expect(status).to eq(200)
        expect(response_data.first[:attributes]).to include(name: 'etat_lu', prompt_verification: false)
      end
    end

    context 'when a method is hidden from the profile' do
      before do
        configuration = AppConfiguration.instance
        configuration.settings['id_config']['id_methods'] = [{ name: 'keycloak', provider: 'idporten', hide_from_profile: true }]
        configuration.save!
      end

      example 'Does not prompt users to verify with the method and keeps the setting private' do
        do_request
        expect(status).to eq(200)
        expect(response_data.first[:attributes]).to include(name: 'keycloak', prompt_verification: false)
        expect(response_data.first[:attributes]).not_to have_key(:hide_from_profile)
      end
    end

    context 'when methods share a parameter name that is public for only one of them' do
      before do
        configuration = AppConfiguration.instance
        configuration.settings['id_config']['id_methods'] = [
          { name: 'criipto', ui_method_name: 'MitID' },
          { name: 'publik', ui_method_name: 'Connexion Meyzieu' }
        ]
        configuration.save!
      end

      example 'Only exposes the parameter for the method where it is public' do
        do_request
        expect(status).to eq(200)
        attributes_by_name = response_data.to_h { |method| [method[:attributes][:name], method[:attributes]] }
        expect(attributes_by_name['criipto'][:ui_method_name]).to eq 'MitID'
        expect(attributes_by_name['publik']).not_to have_key(:ui_method_name)
      end
    end

    context 'when only_show_for_verification is not set' do
      before do
        configuration = AppConfiguration.instance
        configuration.settings['id_config']['id_methods'] = [
          { name: 'nemlog_in' },
          { name: 'criipto', only_show_for_verification: false }
        ]
        configuration.save!
      end

      example 'Does not expose only_show_for_verification' do
        do_request
        expect(status).to eq(200)
        response_data.each do |method|
          expect(method[:attributes]).not_to have_key(:only_show_for_verification)
        end
      end
    end
  end

  get 'web_api/v1/id_methods/first_enabled_verification_method' do
    example_request 'Returns the first id method enabled' do
      expect(status).to eq(200)
      expect(response_data).to eq(
        {
          id: '7ccd453d-0eaf-412a-94a2-ae703b1b3e3f',
          type: 'id_method',
          attributes: {
            name: 'cow',
            authentication_method: false,
            verification_method: true,
            prompt_verification: true,
            method_metadata: {
              allowed_for_verified_actions: false,
              locked_attributes: [],
              locked_custom_fields: [],
              name: 'cow',
              other_attributes: [],
              other_custom_fields: [],
              confirmed_email_always_present: false
            }
          }
        }
      )
    end
  end
end
