# frozen_string_literal: true

require 'rails_helper'

describe Onboarding::OnboardingService do
  let(:service) { described_class.new }

  describe 'current_campaign' do
    let(:custom_field) { create(:custom_field) }
    let(:user) do
      create(
        :user,
        bio_multiloc: { en: "I'm a great bloke" },
        custom_field_answers: [build(:custom_field_answer, custom_field: custom_field, value: 'Quite often')]
      )
    end

    it 'raises an error when no user is passed' do
      expect { service.current_campaign(nil) }.to raise_error ArgumentError
    end

    it 'returns :complete_profile when the user has an empty bio' do
      user.update!(bio_multiloc: {})
      expect(service.current_campaign(user)).to eq :complete_profile
    end

    it 'returns :complete_profile when the user has empty signup fields' do
      user.custom_field_answers.destroy_all
      expect(service.current_campaign(user)).to eq :complete_profile
    end

    it 'returns :complete_profile when the user has no avatar configured and user_avatars feature fag is enabled' do
      config = AppConfiguration.instance
      config.settings['user_avatars']['enabled'] = true
      config.save!

      user.remove_avatar!
      expect(service.current_campaign(user)).to eq :complete_profile
    end

    it 'returns :default when the user has no avatar configured and user_avatars feature flag is disabled' do
      config = AppConfiguration.instance
      config.settings['user_avatars']['enabled'] = false
      config.save!
      user.remove_avatar!
      expect(service.current_campaign(user)).to eq :default
    end

    it 'returns :default when a user with an incomplete profile dismissed :complete_profile' do
      user.update!(bio_multiloc: {})
      Onboarding::CampaignDismissal.create(user: user, campaign_name: 'complete_profile')
      expect(service.current_campaign(user)).to eq :default
    end

    context 'when a custom message is configured' do
      before do
        AppConfiguration.instance.tap do |cfg|
          cfg.settings['core']['custom_onboarding_message'] = { en: 'Do the hippy shake' }
        end.save!
      end

      it 'returns :custom_cta when a custom message is configured' do
        expect(service.current_campaign(user)).to eq :custom_cta
      end

      it 'returns :default when a custom message is configured and a user dismissed :custom_cta' do
        Onboarding::CampaignDismissal.create(user: user, campaign_name: 'custom_cta')
        expect(service.current_campaign(user)).to eq :default
      end
    end

    it 'returns :default when no custom message is configured' do
      expect(service.current_campaign(user)).to eq :default
    end

    context 'verification' do
      before do
        allow_test_id_methods
        @app_config = AppConfiguration.instance.tap do |cfg|
          cfg.settings['id_config'] = {
            allowed: true,
            enabled: true,
            id_methods: [
              { name: 'fake_sso' }
            ]
          }
          cfg.save!
        end
      end

      context 'when the user is verified' do
        let(:verified_user) { create(:user, verified: true) }

        it { expect(service.current_campaign(verified_user)).not_to eq :verification }
      end

      context 'when the user is not verified' do
        let(:user_not_verified) { create(:user, verified: false) }

        it { expect(service.current_campaign(user_not_verified)).to eq(:verification) }

        it 'does not return :verification if the user dismissed :verification' do
          Onboarding::CampaignDismissal.create(user: user_not_verified, campaign_name: 'verification')
          expect(service.current_campaign(user_not_verified)).not_to eq :verification
        end

        context 'when there are no verification methods' do
          it 'does not return :verification' do
            settings = AppConfiguration.instance.settings
            settings['id_config']['id_methods'] = []
            AppConfiguration.instance.update!(settings:)
            Onboarding::CampaignDismissal.create(user: user_not_verified, campaign_name: 'verification')
            expect(service.current_campaign(user_not_verified)).not_to eq :verification
          end
        end

        context 'when all verification methods are employee-only' do
          it 'does not return :verification' do
            settings = AppConfiguration.instance.settings
            settings['id_config']['id_methods'] = [{ name: 'etat_lu' }]
            AppConfiguration.instance.update!(settings:)
            expect(service.current_campaign(user_not_verified)).not_to eq :verification
          end
        end

        [
          { name: 'acm' },
          { name: 'id_austria' },
          { name: 'keycloak', provider: 'idporten' },
          { name: 'twoday' }
        ].each do |method_config|
          context "when the only verification method is #{method_config[:name]}" do
            def configure_method(method_config)
              settings = AppConfiguration.instance.settings
              settings['id_config']['id_methods'] = [method_config]
              AppConfiguration.instance.update!(settings:)
            end

            it 'does not return :verification if the method is hidden from the profile' do
              configure_method(method_config.merge(hide_from_profile: true))
              expect(service.current_campaign(user_not_verified)).not_to eq :verification
            end

            it 'returns :verification if the method is not hidden from the profile' do
              configure_method(method_config.merge(hide_from_profile: false))
              expect(service.current_campaign(user_not_verified)).to eq :verification
            end
          end
        end

        context 'when only some verification methods are hidden from the profile' do
          it 'returns :verification' do
            settings = AppConfiguration.instance.settings
            settings['id_config']['id_methods'] = [{ name: 'id_austria', hide_from_profile: true }, { name: 'fake_sso' }]
            AppConfiguration.instance.update!(settings:)
            expect(service.current_campaign(user_not_verified)).to eq :verification
          end
        end

        context 'when only some verification methods are employee-only' do
          it 'returns :verification' do
            settings = AppConfiguration.instance.settings
            settings['id_config']['id_methods'] = [{ name: 'etat_lu' }, { name: 'fake_sso' }]
            AppConfiguration.instance.update!(settings:)
            expect(service.current_campaign(user_not_verified)).to eq :verification
          end
        end
      end
    end
  end
end
