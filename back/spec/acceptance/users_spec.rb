# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'
require 'test_prof/recipes/rspec/factory_default'

resource 'Users' do
  explanation 'Citizens and city administrators.'

  before do
    header 'Content-Type', 'application/json'
  end

  context 'when not authenticated' do
    get 'web_api/v1/users/me' do
      example_request '[error] Get the authenticated user' do
        assert_status 401
      end
    end

    get 'web_api/v1/users' do
      with_options scope: :page do
        parameter :number, 'Page number'
        parameter :size, 'Number of users per page'
      end

      parameter :search, 'Filter by searching in first_name, last_name and email', required: false
      parameter :group, 'Filter by group_id', required: false
      parameter :project, 'Filter by users who participated in the project (by project id)', required: false
      parameter :project_reviewer, 'When true, return only project reviewers. When false, exclude project reviewers.', required: false
      parameter :admins_only, 'Return only admins', required: false
      parameter :can_moderate, 'Return only admins and moderators', required: false

      parameter :can_moderate_project, <<~DESC, required: false
        All admins + users who can moderate the project (by project id), excluding folder moderators of folder
        containing project (who can, in fact, moderate the project), OR All admins + users with project moderator role
        (if no project ID provided).
      DESC

      parameter :is_not_project_moderator, <<~DESC, required: false
        Users who are not project moderators of project, OR Users who do not have project moderator role (if no project ID provided).
      DESC

      parameter :is_not_folder_moderator, <<~DESC, required: false
        Users who are not folder moderators of folder (by folder id), OR Users who do not have folder moderator role
        (if no folder ID provided).
      DESC

      parameter :sort, <<~DESC, required: false
        Sort user by 'created_at', '-created_at', 'registration_completed_at', '-registration_completed_at',
        'last_name', '-last_name', 'email', '-email', 'role', '-role'
      DESC

      example_request '[error] List all users' do
        assert_status 401
      end
    end

    get 'web_api/v1/users/as_xlsx' do
      parameter :group, 'Filter by group_id', required: false
      parameter :project, 'Filter by users who participated in the project (by project id)', required: false
      parameter :users, 'Filter out only users with the provided user ids', required: false

      example_request '[error] XLSX export' do
        assert_status 401
      end
    end

    get 'web_api/v1/users/:id' do
      before do
        @user = create(:user)
        create(:idea, author: @user) # without participation the user cannot be seen
        settings = AppConfiguration.instance.settings
        settings['password_login'] = {
          'allowed' => true,
          'enabled' => true,
          'minimum_length' => 6
        }
      end

      let(:id) { @user.id }

      example 'Get a non-authenticated user does not expose the email', document: false do
        do_request

        assert_status 200
        json_response = json_parse(response_body)
        expect(json_response.dig(:data, :attributes, :email)).to be_nil
      end
    end

    post 'web_api/v1/users/check_email' do
      with_options scope: :user do
        parameter :email, 'E-mail address to check', required: true
      end

      context 'when password_login is turned on' do
        before do
          SettingsService.new.activate_feature! 'password_login'
        end

        context 'when a user does not exist' do
          let(:email) { 'test@test.com' }

          example_request 'Returns "terms"' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('terms')
          end
        end

        context 'when a user exists without a password and has email confirmed', document: false do
          context 'when the user has not requested any codes yet' do
            before do
              @user = create(:unconfirmed_user, email: 'test@test.com')
              @user.find_or_create_confirmation(:email_confirmation).confirm!

              allow(RequestEmailConfirmationCodeJob).to receive(:perform_now)
            end

            let(:email) { 'test@test.com' }

            example_request 'Returns "confirm"' do
              expect(@user.password_digest).to be_nil
              assert_status 200
              expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
              expect(RequestEmailConfirmationCodeJob).to have_received(:perform_now).with(@user)
            end
          end

          context 'when the user has already requested a code' do
            before do
              @user = create(:unconfirmed_user, email: 'test@test.com')

              RequestEmailConfirmationCodeJob.perform_now @user

              allow(RequestEmailConfirmationCodeJob).to receive(:perform_now)
            end

            let(:email) { 'test@test.com' }

            example_request 'Returns "confirm"' do
              expect(@user.password_digest).to be_nil
              assert_status 200
              expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
              expect(RequestEmailConfirmationCodeJob).not_to have_received(:perform_now).with(@user)
            end
          end
        end

        context 'when a user exists without a password and does not have email confirmed' do
          before { @user = create(:unconfirmed_user, email: 'test@email.com') }

          let(:email) { 'test@email.com' }

          example_request 'Returns "confirm"' do
            expect(@user.password_digest).to be_nil
            expect(@user.confirmation_required?).to be true
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
          end
        end

        context 'when a user exists with a password and has email confirmed', document: false do
          before { @user = create(:user, email: 'test@test.com') }

          let(:email) { 'test@test.com' }

          example_request 'Returns "password"' do
            expect(@user.password_digest).not_to be_nil
            expect(@user.confirmation_required?).to be false
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('password')
          end
        end

        context 'when a user exists with a password and does not have email confirmed', document: false do
          before do
            @user = create(:unconfirmed_user, email: 'test@test.com', password_digest: 'super_secret')
            allow(RequestEmailConfirmationCodeJob).to receive(:perform_now)
          end

          let(:email) { 'test@test.com' }

          example_request 'Returns "confirm"' do
            expect(@user.password_digest).not_to be_nil
            expect(@user.confirmation_required?).to be true
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
            expect(RequestEmailConfirmationCodeJob).to have_received(:perform_now).with(@user)
          end
        end

        context 'when an invalid email is used', document: false do
          let(:email) { 'test_test.com' }

          example_request '[error] Invalid email' do
            assert_status 422
            expect(json_response_body.dig(:errors, :email, 0, :error)).to eq('invalid')
          end
        end

        context 'when an email used by a pending invite is used', document: false do
          before { create(:invited_user, email: 'test@test.com') }

          let(:email) { 'test@test.com' }

          example_request '[error] Taken by invite' do
            assert_status 422
            expect(json_response_body.dig(:errors, :email, 0, :error)).to eq('taken_by_invite')
          end
        end

        context 'when a user exists with different email casing' do
          before { create(:user, email: 'TeSt@EmAiL.com') }

          let(:email) { 'test@email.com' }

          example_request 'Returns "password" for case-insensitive match' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('password')
          end
        end

        context 'when user was created by SSO, has a password, email confirmed' do
          let(:email) { create(:sso_user).email }

          example_request 'Returns "password"' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('password')
          end
        end

        context 'when user was created by SSO, has a password, email unconfirmed' do
          let(:user) { create(:unconfirmed_user, password_digest: 'super_secret', identities: [create(:facebook_identity)]) }
          let(:email) { user.email }

          example_request 'Returns "confirm"' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
          end
        end

        context 'when user was created by SSO, no password, email confirmed' do
          let(:email) { create(:sso_user, password_digest: nil).email }

          example_request 'Returns "confirm"' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
          end
        end

        context 'when user was created by SSO, no password, email unconfirmed' do
          let(:user) { create(:unconfirmed_user, identities: [create(:facebook_identity)]) }
          let(:email) { user.email }

          example_request 'Returns "confirm"' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
          end
        end
      end

      context 'when password_login is turned off' do
        before do
          @super_admin = create(:super_admin)
          @user = create(:user)
          SettingsService.new.deactivate_feature! 'password_login'
        end

        example 'it works for super admins (necessary for ?super_admin param)' do
          do_request({ user: { email: @super_admin.email } })
          expect(json_response_body[:data][:attributes][:action]).to eq('password')
          assert_status 200
        end

        example 'it does not work for other users' do
          do_request({ user: { email: @user.email } })
          expect(json_response_body.dig(:errors, :email, 0, :error)).to eq('password_login_disabled')
          assert_status 403
        end

        example 'it does not work if user does not exist' do
          do_request({ user: { email: 'nonexisting@user.com' } })
          expect(json_response_body.dig(:errors, :email, 0, :error)).to eq('password_login_disabled')
          assert_status 403
        end
      end

      context 'when the email domain has SSO enforced' do
        before do
          SettingsService.new.activate_feature! 'password_login'
          settings = AppConfiguration.instance.settings
          settings['id_config'] = {
            'allowed' => true,
            'enabled' => true,
            'id_methods' => [
              { 'name' => 'azureactivedirectory', 'enforced_email_domains' => 'example.com' }
            ]
          }
          AppConfiguration.instance.update!(settings: settings)
        end

        let(:email) { 'user@example.com' }

        example_request 'Returns 422 with sso_enforced_for_domain error' do
          assert_status 422
          expect(json_response_body.dig(:errors, :email, 0, :error)).to eq('sso_enforced_for_domain')
        end
      end
    end

    post 'web_api/v1/users/check_phone' do
      with_options scope: :user do
        parameter :phone, 'Phone number to check', required: true
      end

      context 'when the sms and password_login features are turned on' do
        include_context 'with sms feature enabled'

        before do
          SettingsService.new.activate_feature! 'password_login'
          SettingsService.new.activate_feature! 'sms_login'
        end

        context 'when a user does not exist' do
          let(:phone) { '+1 415 555 2671' }

          example_request 'Returns "terms"' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('terms')
            expect(json_response_body[:data][:attributes][:code_retry_after]).to eq 0
          end
        end

        # The confirmation step counts this down instead of offering a resend that
        # the backend would reject.
        context 'when a code was sent moments ago', document: false do
          before do
            @user = create(:unconfirmed_phone_user, phone: '+14155552671')
            RequestPhoneConfirmationCodeJob.issue_code!(@user)
          end

          let(:phone) { '+14155552671' }

          example_request 'Returns how long until a new code can be requested' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:code_retry_after]).to be_between(1, 60)
          end
        end

        context 'when a user exists without a password and has not confirmed their phone' do
          before do
            @user = create(:unconfirmed_phone_user, phone: '+14155552671')
            allow(RequestPhoneConfirmationCodeJob).to receive(:issue_code_and_deliver_later)
          end

          let(:phone) { '+1 415 555 2671' }

          example_request 'Returns "confirm" and sends a code' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
            expect(RequestPhoneConfirmationCodeJob).to have_received(:issue_code_and_deliver_later).with(@user)
          end
        end

        context 'when the user has already requested a code', document: false do
          before do
            @user = create(:unconfirmed_phone_user, phone: '+14155552671')
            @user.find_or_create_confirmation(:phone_confirmation).reset_code! # as if a code had already been requested

            allow(RequestPhoneConfirmationCodeJob).to receive(:issue_code_and_deliver_later)
          end

          let(:phone) { '+14155552671' }

          example_request 'Returns "confirm" without resending a code' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
            expect(RequestPhoneConfirmationCodeJob).not_to have_received(:issue_code_and_deliver_later).with(@user)
          end
        end

        context 'when a user exists without a password and has confirmed their phone', document: false do
          before do
            @user = create(:unconfirmed_phone_user, phone: '+14155552671')
            @user.find_or_create_confirmation(:phone_confirmation).confirm!
            allow(RequestPhoneConfirmationCodeJob).to receive(:issue_code_and_deliver_later)
          end

          let(:phone) { '+14155552671' }

          example_request 'Returns "confirm"' do
            expect(@user.password_digest).to be_nil
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
            expect(RequestPhoneConfirmationCodeJob).to have_received(:issue_code_and_deliver_later).with(@user)
          end
        end

        context 'when a user exists with a password and has confirmed their phone' do
          before { @user = create(:user, :with_confirmed_phone, phone: '+14155552671') }

          let(:phone) { '+14155552671' }

          example_request 'Returns "password"' do
            expect(@user.password_digest).not_to be_nil
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('password')
          end
        end

        context 'when a user exists with a password but has not confirmed their phone', document: false do
          before do
            @user = create(:user, phone: '+14155552671')
            allow(RequestPhoneConfirmationCodeJob).to receive(:issue_code_and_deliver_later)
          end

          let(:phone) { '+14155552671' }

          example_request 'Returns "confirm"' do
            expect(@user.password_digest).not_to be_nil
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('confirm')
            expect(RequestPhoneConfirmationCodeJob).to have_received(:issue_code_and_deliver_later).with(@user)
          end
        end

        context 'when the number is submitted in a different format' do
          before { create(:user, :with_confirmed_phone, phone: '+14155552671') }

          let(:phone) { '+1 (415) 555-2671' }

          example_request 'Returns "password" for the same number in E.164 form' do
            assert_status 200
            expect(json_response_body[:data][:attributes][:action]).to eq('password')
          end
        end

        context 'when an invalid phone number is used', document: false do
          let(:phone) { 'not-a-number' }

          example_request '[error] Invalid phone number' do
            assert_status 422
            expect(json_response_body.dig(:errors, :phone, 0, :error)).to eq('invalid')
          end
        end

        context 'when the country is not allowed', document: false do
          before do
            SettingsService.new.activate_feature!('sms', settings: { 'allowed_country_codes' => ['BE'] })
          end

          let(:phone) { '+1 415 555 2671' }

          example_request '[error] Unsupported country' do
            assert_status 422
            expect(json_response_body.dig(:errors, :phone, 0, :error)).to eq('unsupported_country')
          end
        end
      end

      context 'when the sms feature is turned off' do
        before { SettingsService.new.activate_feature! 'password_login' }

        let(:phone) { '+14155552671' }

        example_request 'It does not work' do
          assert_status 401
        end
      end

      context 'when password_login is turned off' do
        include_context 'with sms feature enabled'

        before { SettingsService.new.deactivate_feature! 'password_login' }

        let(:phone) { '+14155552671' }

        example_request 'It does not work' do
          assert_status 401
        end
      end
    end

    post 'web_api/v1/users' do
      with_options scope: 'user' do
        parameter :email, 'E-mail address', required: true
        parameter :locale, 'Locale (must be one of the tenant locales)', required: true
        parameter :claim_tokens, <<~DESC
          Tokens used to claim anonymous participation data (e.g., ideas) created before registration.
          If confirmation is required, tokens are marked as pending until confirmed.
          Otherwise, participation data is claimed immediately.
        DESC
      end

      ValidationErrorHelper.new.error_fields(self, User)

      context 'when the email domain has SSO enforced' do
        before do
          SettingsService.new.activate_feature! 'password_login'
          settings = AppConfiguration.instance.settings
          settings['id_config'] = {
            'allowed' => true,
            'enabled' => true,
            'id_methods' => [
              { 'name' => 'azureactivedirectory', 'enforced_email_domains' => 'example.com' }
            ]
          }
          AppConfiguration.instance.update!(settings: settings)
        end

        let(:email) { 'newuser@example.com' }
        let(:locale) { 'en' }

        example_request 'Returns 422 with sso_enforced_for_domain error' do
          assert_status 422
          expect(json_response_body.dig(:errors, :email, 0, :error)).to eq('sso_enforced_for_domain')
        end
      end

      context 'when password_login is turned on' do
        before do
          SettingsService.new.activate_feature! 'password_login'
          allow(RequestEmailConfirmationCodeJob).to receive(:perform_now)
        end

        let(:email) { Faker::Internet.email }
        let(:locale) { 'en' }

        describe 'create a user with no password' do
          example_request 'User successfully created and requires confirmation' do
            assert_status 201
            user = User.order(:created_at).last
            expect(RequestEmailConfirmationCodeJob).to have_received(:perform_now).with(user).once
            expect(user.confirmation_required?).to be(true)
          end

          example_request 'Registration is not completed by default' do
            assert_status 201
            expect(response_data.dig(:attributes, :registration_completed_at)).to be_nil
          end

          context 'with claim_tokens' do
            let!(:claim_token) { create(:claim_token) }
            let(:idea) { claim_token.item }
            let(:claim_tokens) { [claim_token.token] }

            example 'marks claim tokens as pending for the new user', document: false do
              do_request
              assert_status 201

              user = User.find(response_data[:id])

              expect(claim_token.reload.pending_claimer_id).to eq(user.id)
              expect(idea.reload.author_id).to be_nil # Not yet claimed
            end
          end
        end

        describe 'When there is an existing user' do
          context 'when there is an existing user that has no password' do
            example 'email taken error is returned and confirmation requirement is not reset' do
              existing_user = create(:unconfirmed_user, email: email)
              existing_user.find_or_create_confirmation(:email_confirmation).confirm!

              do_request
              assert_status 422
              expect(json_response_body.dig(:errors, :email, 0, :error)).to eq('taken')
              expect(existing_user.confirmation_required?).to be(false)
            end

            context 'when the request tries to pass additional changed attributes', document: false do
              let(:first_name) { Faker::Name.first_name }

              example 'email taken error is returned and confirmation requirement is not reset' do
                existing_user = create(:unconfirmed_user, email: email)
                existing_user.find_or_create_confirmation(:email_confirmation).confirm!

                do_request
                assert_status 422
                expect(json_response_body.dig(:errors, :email, 0, :error)).to eq('taken')
                expect(existing_user.confirmation_required?).to be(false)
              end
            end
          end

          context 'when there is an existing user WITH a password' do
            example 'email taken error is returned and confirmation requirement is not reset' do
              existing_user = create(:user, email: email, password: 'gravy123')

              do_request
              assert_status 422
              expect(json_response_body.dig(:errors, :email, 0, :error)).to eq('taken')
              expect(existing_user.confirmation_required?).to be(false)
            end
          end
        end
      end
    end

    post 'web_api/v1/users/create_phone' do
      with_options scope: 'user' do
        parameter :phone, 'Phone number', required: true
        parameter :locale, 'Locale (must be one of the tenant locales)', required: true
        parameter :claim_tokens, <<~DESC
          Tokens used to claim anonymous participation data (e.g., ideas) created before registration.
          They are marked as pending until the phone number is confirmed.
        DESC
      end

      ValidationErrorHelper.new.error_fields(self, User)

      let(:locale) { 'en' }

      context 'when the sms and password_login features are turned on' do
        include_context 'with sms feature enabled'

        before do
          SettingsService.new.activate_feature! 'password_login'
          SettingsService.new.activate_feature! 'sms_login'
          allow(RequestPhoneConfirmationCodeJob).to receive(:issue_code_and_deliver_later)
        end

        let(:phone) { '+1 415 555 2671' }

        example_request 'User successfully created, gets an SMS code and requires confirmation' do
          assert_status 201
          user = User.order(:created_at).last
          expect(user.phone).to eq '+14155552671'
          expect(user.phone_confirmed_at).to be_nil
          expect(user.registration_completed_at).to be_nil
          expect(RequestPhoneConfirmationCodeJob).to have_received(:issue_code_and_deliver_later).with(user).once
        end

        example 'No email confirmation code is sent' do
          allow(RequestEmailConfirmationCodeJob).to receive(:perform_now)
          allow(RequestNewEmailConfirmationCodeJob).to receive(:perform_now)

          do_request
          assert_status 201
          expect(RequestEmailConfirmationCodeJob).not_to have_received(:perform_now)
          expect(RequestNewEmailConfirmationCodeJob).not_to have_received(:perform_now)
        end

        describe 'with claim_tokens' do
          let!(:claim_token) { create(:claim_token) }
          let(:claim_tokens) { [claim_token.token] }

          example_request 'Claim tokens are marked as pending until the phone is confirmed' do
            assert_status 201
            user = User.order(:created_at).last
            expect(claim_token.reload.pending_claimer_id).to eq(user.id)
          end
        end

        context 'when the phone number is invalid' do
          let(:phone) { 'not-a-number' }

          example_request '[error] Invalid phone number' do
            assert_status 422
            expect(json_response_body.dig(:errors, :phone, 0, :error)).to eq('invalid')
            expect(User.count).to eq 0
          end
        end

        context 'when the phone number is not a real number' do
          let(:phone) { '+1 000 000 0000' }

          example_request '[error] Invalid phone number', document: false do
            assert_status 422
            expect(json_response_body.dig(:errors, :phone, 0, :error)).to eq('invalid')
            expect(User.count).to eq 0
          end
        end

        context 'when the phone number is blank' do
          let(:phone) { '' }

          example_request '[error] Invalid phone number', document: false do
            assert_status 422
            expect(json_response_body.dig(:errors, :phone, 0, :error)).to eq('invalid')
            expect(User.count).to eq 0
          end
        end

        context 'when the phone number is missing' do
          let(:phone) { nil }

          example_request '[error] Invalid phone number', document: false do
            assert_status 422
            expect(json_response_body.dig(:errors, :phone, 0, :error)).to eq('invalid')
            expect(User.count).to eq 0
          end
        end

        context 'when the phone number is already taken' do
          before { create(:user, :with_confirmed_phone, phone: '+14155552671') }

          example_request '[error] Phone number taken' do
            assert_status 422
            expect(json_response_body.dig(:errors, :phone, 0, :error)).to eq('taken')
          end
        end

        context 'when the country is not allowed' do
          before do
            SettingsService.new.activate_feature!('sms', settings: { 'allowed_country_codes' => ['BE'] })
          end

          example_request '[error] Unsupported country' do
            assert_status 422
            expect(json_response_body.dig(:errors, :phone, 0, :error)).to eq('unsupported_country')
          end
        end
      end

      context 'when the sms feature is turned off' do
        before { SettingsService.new.activate_feature! 'password_login' }

        let(:phone) { '+14155552671' }

        example_request 'It does not work' do
          assert_status 401
        end
      end
    end

    get 'web_api/v1/users/me/ping' do
      example_request '[error] Ping without authentication' do
        assert_status 401
      end
    end
  end

  context 'when authenticated' do
    before do
      @user = create(:user, last_name: 'Smith')
      header_token_for @user
    end

    post 'web_api/v1/users/me/early_access_declines' do
      example '[error] A resident cannot answer an early access invitation', document: false do
        do_request(feature: 'spaces')

        assert_status 401
      end
    end

    context 'when admin' do
      before do
        @user.update!(roles: [{ type: 'admin' }])
        header_token_for @user # role change invalidates the earlier token; re-authenticate
      end

      post 'web_api/v1/users/me/early_access_declines' do
        parameter :feature, 'The early access feature the user said "Not now" to'

        context 'with features in early access' do
          before do
            allow(AppConfiguration::Settings).to receive(:early_access_tiers)
              .and_return({ 'spaces' => 'general', 'project_planning_calendar' => 'internal' })
          end

          example 'Say "Not now" to trying an early access feature' do
            do_request(feature: 'spaces')

            assert_status 200
            expect(response_data.dig(:attributes, :early_access_prompts_due)).not_to include('spaces')
            expect(@user.reload.early_access_prompts.dig('spaces', 'declines')).to eq 1
          end

          example '[error] Say "Not now" to a feature that is not offered', document: false do
            do_request(feature: 'project_planning_calendar')

            assert_status 422
            expect(@user.reload.early_access_prompts).to eq({})
          end
        end
      end

      get 'web_api/v1/users' do
        with_options scope: :page do
          parameter :number, 'Page number'
          parameter :size, 'Number of users per page'
        end
        parameter :search, 'Filter by searching in first_name, last_name and email', required: false
        parameter :sort, <<~DESC, required: false
          Sort user by 'created_at', '-created_at', 'registration_completed_at', '-registration_completed_at',
          'last_name', '-last_name', 'email', '-email', 'role', '-role'
        DESC
        parameter :group, 'Filter by group_id', required: false
        parameter :project, 'Filter by users who participated in the project (by project id)', required: false
        parameter :can_moderate_project, 'Filter by users (and admins) who can moderate the project (by id)', required: false
        parameter :can_moderate, 'Return only admins and moderators', required: false
        parameter :admins_only, 'Return only admins', required: false
        parameter :project_reviewer, 'Return only admins that are project reviewers', required: false
        parameter :blocked, 'Return only blocked users', required: false
        parameter :only_email_bounced, 'Return only users whose email permanently bounced', required: false

        example 'List all users' do
          %w[Bednar Cole Hagenes MacGyver Oberbrunner].each { |l| create(:user, last_name: l) }
          do_request
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response[:data].size).to eq 6
        end

        example 'List all users includes user blocking related data', document: false do
          do_request
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response[:data][0][:attributes]).to have_key(:blocked)
          expect(json_response[:data][0][:attributes]).to have_key(:block_start_at)
          expect(json_response[:data][0][:attributes]).to have_key(:block_end_at)
          expect(json_response[:data][0][:attributes]).to have_key(:block_reason)
        end

        example 'List users whose email bounced, including pending invitees' do
          bounced = create(:user, email_bounced_at: 1.day.ago)
          bounced_invitee = create(:invited_user, email_bounced_at: 1.day.ago)
          create(:user)

          do_request only_email_bounced: true, include_inactive: true

          expect(status).to eq 200
          expect(response_data.pluck(:id)).to contain_exactly(bounced.id, bounced_invitee.id)
          expect(response_data.first[:attributes]).to include(:email_bounced_at, :email_bounce_reason)
        end

        example 'Get all users on the second page with fixed page size' do
          %w[Bednar Cole Hagenes MacGyver Oberbrunner].each { |l| create(:user, last_name: l) }
          do_request({ 'page[number]' => 2, 'page[size]' => 2 })
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response[:data].size).to eq 2
        end

        example 'Search for users' do
          users = [
            create(:user, first_name: 'Joskelala'),
            create(:user, last_name: 'Rudolf')
          ]

          do_request search: 'joskela'
          json_response = json_parse(response_body)
          expect(json_response[:data].size).to eq 1
          expect(json_response[:data][0][:id]).to eq users[0].id
        end

        example 'Search for users with sort parameter', document: false do
          users = [
            create(:user, first_name: 'Joskelala'),
            create(:user, last_name: 'Rudolf')
          ]

          do_request search: 'joskela', sort: 'role'
          json_response = json_parse(response_body)
          expect(json_response[:data].size).to eq 1
          expect(json_response[:data][0][:id]).to eq users[0].id
        end

        example 'List all users sorted by last_name' do
          %w[Bednar Cole Hagenes MacGyver Oberbrunner].each { |l| create(:user, last_name: l) }
          do_request sort: 'last_name'

          assert_status 200
          json_response = json_parse(response_body)

          sorted_last_names = User.pluck(:last_name).sort
          expect(json_response[:data].map { |u| u.dig(:attributes, :last_name) }).to eq sorted_last_names
        end

        example 'List all users sorted by email', document: false do
          %w[Bednar Cole Hagenes].each { |l| create(:user, last_name: l) }

          do_request sort: 'email'

          assert_status 200
          expect(response_data.map { |u| u.dig(:attributes, :email) }).to eq User.order(:email).pluck(:email)
        end

        example 'List all users sorted by -email', document: false do
          %w[Bednar Cole Hagenes].each { |l| create(:user, last_name: l) }

          do_request sort: '-email'

          assert_status 200
          expect(response_data.map { |u| u.dig(:attributes, :email) }).to eq User.order(email: :desc).pluck(:email)
        end

        example 'List all users sorted by last_active_at' do
          %w[Bednar Cole Hagenes MacGyver Oberbrunner].each { |l| create(:user, last_name: l) }
          User.all.each_with_index do |user, i|
            user.update!(last_active_at: Time.now - i.days)
          end

          do_request sort: 'last_active_at'

          assert_status 200
          json_response = json_parse(response_body)

          sorted_by_last_active_at_emails = User.order(:last_active_at).pluck(:email)
          expect(json_response[:data].map { |u| u.dig(:attributes, :email) }).to eq sorted_by_last_active_at_emails
        end

        example 'List all users sorted by last_active_at lists nil values first', document: false do
          %w[Bednar Cole Hagenes MacGyver Oberbrunner].each { |l| create(:user, last_name: l) }
          User.all.each_with_index do |user, i|
            user.update!(last_active_at: Time.now - i.days)
          end

          inactive_user = User.last
          inactive_user.update!(last_active_at: nil)

          do_request sort: 'last_active_at'

          assert_status 200
          json_response = json_parse(response_body)

          expect(json_response[:data].map { |u| u.dig(:attributes, :email) }.first).to eq inactive_user.email
        end

        example 'List all users sorted by -last_active_at' do
          %w[Bednar Cole Hagenes MacGyver Oberbrunner].each { |l| create(:user, last_name: l) }
          User.all.each_with_index do |user, i|
            user.update!(last_active_at: Time.now - i.days)
          end

          do_request sort: '-last_active_at'

          assert_status 200
          json_response = json_parse(response_body)

          sorted_by_last_active_at_emails = User.order(last_active_at: :desc).pluck(:email)
          expect(json_response[:data].map { |u| u.dig(:attributes, :email) }).to eq sorted_by_last_active_at_emails
        end

        example 'List all users sorted by -last_active_at lists nil values last', document: false do
          %w[Bednar Cole Hagenes MacGyver Oberbrunner].each { |l| create(:user, last_name: l) }
          User.all.each_with_index do |user, i|
            user.update!(last_active_at: Time.now - i.days)
          end

          inactive_user = User.first
          inactive_user.update!(last_active_at: nil)

          do_request sort: '-last_active_at'

          assert_status 200
          json_response = json_parse(response_body)

          expect(json_response[:data].map { |u| u.dig(:attributes, :email) }.last).to eq inactive_user.email
        end

        # Backdates every user, the admin from the outer context included, so they
        # all have distinct dates and the expected order is unambiguous.
        def create_users_registered_on_distinct_days
          %w[Bednar Cole Hagenes].each { |l| create(:user, last_name: l) }
          User.all.each_with_index do |user, i|
            user.update!(registration_completed_at: Time.now - i.days)
          end
        end

        example 'List all users sorted by registration_completed_at' do
          create_users_registered_on_distinct_days

          do_request sort: 'registration_completed_at'

          assert_status 200
          expect(response_data.pluck(:id)).to eq User.order(:registration_completed_at).pluck(:id)
        end

        example 'List all users sorted by -registration_completed_at' do
          create_users_registered_on_distinct_days

          do_request sort: '-registration_completed_at'

          assert_status 200
          expect(response_data.pluck(:id)).to eq User.order(registration_completed_at: :desc).pluck(:id)
        end

        # Users without a registration date are only returned when include_inactive is set,
        # since the index applies the `registered` scope otherwise. A pending invite has no
        # date and sorts as the most recent: first when descending, last when ascending.
        {
          'registration_completed_at' => :last,
          '-registration_completed_at' => :first
        }.each do |sort_param, nil_position|
          example "List all users sorted by #{sort_param} lists nil values #{nil_position}", document: false do
            create_users_registered_on_distinct_days
            invitee = create(:invited_user)

            do_request sort: sort_param, include_inactive: true

            assert_status 200
            expect(response_data.pluck(:id).public_send(nil_position)).to eq invitee.id
          end
        end

        # Both invitees lack a registration date, so only the tie-breaker decides their order.
        example 'List all users sorted by -registration_completed_at breaks ties on created_at', document: false do
          older, newer = create_list(:invited_user, 2)
          older.update!(created_at: 2.days.ago)
          newer.update!(created_at: 1.day.ago)

          do_request sort: '-registration_completed_at', include_inactive: true

          assert_status 200
          expect(response_data.pluck(:id).first(2)).to eq [newer.id, older.id]
        end

        example 'List all users sorted by registration_completed_at breaks ties on created_at', document: false do
          older, newer = create_list(:invited_user, 2)
          older.update!(created_at: 2.days.ago)
          newer.update!(created_at: 1.day.ago)

          do_request sort: 'registration_completed_at', include_inactive: true

          assert_status 200
          expect(response_data.pluck(:id).last(2)).to eq [older.id, newer.id]
        end

        example 'List all users in group' do
          group = create(:group)
          group_users = create_list(:user, 3, manual_groups: [group])

          do_request(group: group.id)
          json_response = json_parse(response_body)

          expect(json_response[:data].size).to eq 3
          expect(json_response[:data].pluck(:id)).to match_array group_users.map(&:id)
        end

        example 'Search for users in group' do
          group = create(:group)

          group_users = [
            create(:user, first_name: 'Joskelala', manual_groups: [group]),
            create(:user, last_name: 'Rudolf', manual_groups: [group])
          ]

          do_request(group: group.id, search: 'joskela')
          json_response = json_parse(response_body)

          expect(json_response[:data].size).to eq 1
          expect(json_response[:data][0][:id]).to eq group_users[0].id
        end

        example 'List all users in group, ordered by role' do
          group = create(:group)

          admin = create(:admin, manual_groups: [group])
          moderator = create(:project_moderator, manual_groups: [group])
          both = create(:project_moderator, manual_groups: [group])
          both.add_role('admin').save!

          group_users = [admin, both, moderator] + create_list(:user, 3, manual_groups: [group])

          do_request(group: group.id, sort: '-role')
          json_response = json_parse(response_body)

          aggregate_failures 'testing json response' do
            expect(json_response[:data].size).to eq 6
            expect(json_response[:data].pluck(:id)).to match_array group_users.map(&:id)
            expect(json_response[:data].pluck(:id).reverse.take(2)).to contain_exactly(admin.id, both.id)
          end
        end

        describe 'List all users in group' do
          example 'with correct pagination', document: false do
            page_size = 5
            project = create(:project)
            group = create(
              :smart_group,
              rules: [
                { ruleType: 'participated_in_project', predicate: 'in', value: [project.id] }
              ]
            )
            Array.new(page_size + 1) do |_i|
              create(:idea, project: project, author: create(:user))
            end

            do_request(group: group.id, page: { number: 1, size: page_size })
            json_response = json_parse(response_body)

            expect(json_response[:links][:next]).to be_present
          end
        end

        example 'Return not found when private_attributes_in_export is disabled' do
          settings = AppConfiguration.instance.settings
          settings['core']['private_attributes_in_export'] = false
          AppConfiguration.instance.update!(settings: settings)

          project = create(:project)

          do_request(project: project.id)
          expect(status).to eq 404
        end

        example 'List all users who participated in a project' do
          project = create(:project)

          # Create participants: users who participated in the project
          participant1 = create(:user)
          participant2 = create(:user)

          # Create non-participants: users who didn't participate
          _non_participant1 = create(:user)
          _non_participant2 = create(:user)

          # Create participation data
          create(:idea, project: project, author: participant1)
          create(:comment, idea: create(:idea), author: participant2)

          # Ensure ParticipantsService finds the participants
          allow_any_instance_of(ParticipantsService).to receive(:project_participants)
            .with(project)
            .and_return(User.where(id: [participant1.id, participant2.id]))

          do_request(project: project.id)
          json_response = json_parse(response_body)

          expect(json_response[:data].size).to eq 2
          expect(json_response[:data].pluck(:id)).to contain_exactly(participant1.id, participant2.id)
        end

        example 'List users who participated in a project with search' do
          project = create(:project)

          participant1 = create(:user, first_name: 'ProjectUser')
          participant2 = create(:user, first_name: 'AnotherParticipant')
          _non_participant = create(:user, first_name: 'ProjectUser')

          # Create participation data
          create(:idea, project: project, author: participant1)
          create(:idea, project: project, author: participant2)

          # Mock ParticipantsService to return only project participants
          allow_any_instance_of(ParticipantsService).to receive(:project_participants)
            .with(project)
            .and_return(User.where(id: [participant1.id, participant2.id]))

          do_request(project: project.id, search: 'ProjectUser')
          json_response = json_parse(response_body)

          expect(json_response[:data].size).to eq 1
          expect(json_response[:data][0][:id]).to eq participant1.id
        end

        example 'Integration test: List users who participated in a project using real ParticipantsService', document: false do
          # This test uses real participation data without mocking ParticipantsService
          project = create(:project)

          participant1 = create(:user)
          participant2 = create(:user)
          non_participant = create(:user)

          # Create real participation data that ParticipantsService will detect
          idea1 = create(:idea, project: project, author: participant1)
          _idea2 = create(:idea, project: project, author: participant2)

          # Also test comment participation
          _comment = create(:comment, idea: idea1, author: participant2)

          # Ensure analytics data is populated if needed
          Analytics::PopulateDimensionsService.populate_types if defined?(Analytics::PopulateDimensionsService)

          do_request(project: project.id)
          json_response = json_parse(response_body)

          # Verify that only participants are returned
          returned_user_ids = json_response[:data].pluck(:id)
          expect(returned_user_ids).to include(participant1.id, participant2.id)
          expect(returned_user_ids).not_to include(non_participant.id)
        end

        describe 'Security tests for project filtering' do
          before do
            @project = create(:project)
            @other_project = create(:project)
            @project_manager = create(:project_moderator, projects: [@project])
            @normal_user = create(:user)
            @participant1 = create(:user)
            @participant2 = create(:user)

            # Create participation data
            create(:idea, project: @project, author: @participant1)
            create(:idea, project: @other_project, author: @participant2)

            # Mock ParticipantsService for both projects
            allow_any_instance_of(ParticipantsService).to receive(:project_participants)
              .with(@project)
              .and_return(User.where(id: [@participant1.id]))
            allow_any_instance_of(ParticipantsService).to receive(:project_participants)
              .with(@other_project)
              .and_return(User.where(id: [@participant2.id]))
          end

          context 'as normal user' do
            before do
              header_token_for @normal_user
            end

            example 'Normal user cannot list users from any project', document: false do
              do_request(project: @project.id)
              expect(status).to eq 401
            end
          end

          context 'as project manager accessing other project' do
            before do
              header_token_for @project_manager
            end

            example 'Project manager can request other project but gets no results due to policy scope', document: false do
              do_request(project: @other_project.id)
              expect(status).to eq 200
              json_response = json_parse(response_body)
              # Policy scope filters out users from projects they don't moderate
              expect(json_response[:data]).to be_empty
            end
          end

          context 'as project manager accessing their project' do
            before do
              header_token_for @project_manager
            end

            example 'Project manager can list users from their project', document: false do
              do_request(project: @project.id)
              expect(status).to eq 200
              json_response = json_parse(response_body)
              expect(json_response[:data].pluck(:id)).to contain_exactly(@participant1.id)
            end
          end
        end

        describe 'Filters' do
          let!(:space_a) { create(:space) }
          let!(:project_a) { create(:project, space: space_a) }
          let!(:folder_a) { create(:project_folder, projects: [project_a], space: space_a) }

          let!(:space_b) { create(:space) }

          let!(:project_b) { create(:project, space: space_b) }
          let!(:folder_b) { create(:project_folder, projects: [project_b], space: space_b) }

          let!(:admin) { create(:admin) }
          let!(:admin_reviewer) { create(:admin, roles: [{ 'type' => 'admin', 'project_reviewer' => true }]) }
          let!(:space_moderator_a) { create(:space_moderator, spaces: [space_a]) }
          let!(:space_moderator_b) { create(:space_moderator) } # For random space
          let!(:folder_moderator_a) { create(:project_folder_moderator, project_folders: [folder_a]) }
          let!(:folder_moderator_b) { create(:project_folder_moderator) } # For random folder
          let!(:project_moderator_a) { create(:project_moderator, projects: [project_a]) }
          let!(:project_moderator_b) { create(:project_moderator) } # For random project
          let!(:normal_user) { create(:user) }

          example 'List only users who can moderate a project' do
            do_request can_moderate_project: project_a.id
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).to contain_exactly(
              @user.id,
              admin.id,
              admin_reviewer.id,
              space_moderator_a.id,
              folder_moderator_a.id,
              project_moderator_a.id
            )
          end

          example 'List only users who can moderate anything' do
            do_request can_moderate: true
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).to contain_exactly(
              @user.id,
              admin.id,
              admin_reviewer.id,
              space_moderator_a.id,
              space_moderator_b.id,
              folder_moderator_a.id,
              folder_moderator_b.id,
              project_moderator_a.id,
              project_moderator_b.id
            )
          end

          example 'List only project moderators' do
            do_request project_moderators_only: true
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).to contain_exactly(project_moderator_a.id, project_moderator_b.id)
          end

          example 'List only users who are not project moderators of a specific project' do
            do_request is_not_project_moderator: project_a.id
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).not_to include(project_moderator_a.id)
            expect(user_ids).to include(
              @user.id,
              admin.id,
              admin_reviewer.id,
              space_moderator_a.id,
              space_moderator_b.id,
              folder_moderator_a.id,
              folder_moderator_b.id,
              project_moderator_b.id,
              normal_user.id
            )
          end

          example 'List only users who are folder moderators' do
            do_request folder_moderators_only: true
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).to contain_exactly(folder_moderator_a.id, folder_moderator_b.id)
          end

          example 'List only users who are not folder moderators of a specific folder' do
            do_request is_not_folder_moderator: folder_a.id
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).not_to include(folder_moderator_a.id)
            expect(user_ids).to include(
              @user.id,
              admin.id,
              admin_reviewer.id,
              space_moderator_a.id,
              space_moderator_b.id,
              folder_moderator_b.id,
              project_moderator_a.id,
              project_moderator_b.id,
              normal_user.id
            )
          end

          example 'List only space moderators' do
            do_request space_moderators_only: true
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).to contain_exactly(space_moderator_a.id, space_moderator_b.id)
          end

          example 'List only users who are not space moderators of a specific space' do
            do_request is_not_space_moderator: space_a.id
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).not_to include(space_moderator_a.id)
            expect(user_ids).to include(
              @user.id,
              admin.id,
              admin_reviewer.id,
              space_moderator_b.id,
              folder_moderator_a.id,
              folder_moderator_b.id,
              project_moderator_a.id,
              project_moderator_b.id,
              normal_user.id
            )
          end

          example 'List only admins' do
            do_request admins_only: true
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).to contain_exactly(@user.id, admin.id, admin_reviewer.id)
          end

          example 'List only project reviewers' do
            do_request project_reviewer: true
            expect(status).to eq 200

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).to contain_exactly(admin_reviewer.id)
          end

          example 'List only users who do not have citizenlab or Govocal email' do
            user_cl = create(:user, email: 'user@citizenlab.co')
            user_gv = create(:user, email: 'user@govocal.com')

            do_request not_citizenlab_member: true

            user_ids = json_parse(response_body)[:data].pluck(:id)

            expect(user_ids).not_to include(user_cl.id, user_gv.id)
            expect(user_ids).to contain_exactly(
              @user.id,
              admin.id,
              admin_reviewer.id,
              space_moderator_a.id,
              space_moderator_b.id,
              folder_moderator_a.id,
              folder_moderator_b.id,
              project_moderator_a.id,
              project_moderator_b.id,
              normal_user.id
            )
          end
        end
      end

      get 'web_api/v1/users/seats' do
        example 'Get number of admin and manager (moderator) seats' do
          create(:super_admin) # super admin are not included in admins

          @admins = [@user, *create_list(:admin, 3)]

          folder_moderators = create_list(:project_folder_moderator, 2, project_folders: [create(:project_folder)])
          project_moderators = create_list(:project_moderator, 4, projects: [create(:project)])
          @moderators = [*folder_moderators, *project_moderators]

          do_request

          expect(status).to eq 200
          expect(response_data[:type]).to eq 'seats'
          attributes = response_data[:attributes]
          expect(attributes[:admins_number]).to eq @admins.size
          expect(attributes[:moderators_number]).to eq @moderators.size
        end
      end

      get 'web_api/v1/users/billed_admins' do
        example 'Get list of admins that are billed' do
          create(:super_admin) # super admin are not included in admins
          @admins = [@user, *create_list(:admin, 3)]
          do_request
          expect(status).to eq 200
          expect(response_data.pluck(:id)).to match_array(@admins.map(&:id))
        end
      end

      get 'web_api/v1/users/billed_moderators' do
        example 'Get list of moderators that are billed' do
          create(:super_admin) # super admin are not included in moderators
          @moderators = create_list(:project_moderator, 3)
          do_request
          expect(status).to eq 200
          expect(response_data.pluck(:id)).to match_array(@moderators.map(&:id))
        end
      end

      get 'web_api/v1/users/as_xlsx' do
        parameter :group, 'Filter by group_id', required: false
        parameter :project, 'Filter by users who participated in the project (by project id)', required: false
        parameter :users, 'Filter out only users with the provided user ids', required: false

        example_request 'XLSX export' do
          expect(status).to eq 200
        end

        describe do
          before do
            @users = create_list(:user, 10)
            @group = create(:group)
            @members = @users.shuffle.take(4)
            @members.each do |usr|
              create(:membership, user: usr, group: @group)
            end
          end

          let(:group) { @group.id }

          example_request 'XLSX export all users from a group' do
            expect(status).to eq 200
            xlsx_hash = XlsxService.new.xlsx_to_hash_array RubyXL::Parser.parse_buffer(response_body).stream
            expect(xlsx_hash.pluck('id')).to match_array @members.map(&:id)
          end
        end

        describe do
          before do
            @project = create(:project)
            @participant1 = create(:user)
            @participant2 = create(:user)
            @non_participant = create(:user)

            # Create participation data
            create(:idea, project: @project, author: @participant1)
            create(:idea, project: @project, author: @participant2)

            # Mock ParticipantsService to return project participants
            allow_any_instance_of(ParticipantsService).to receive(:project_participants)
              .with(@project)
              .and_return(User.where(id: [@participant1.id, @participant2.id]))
          end

          let(:project) { @project.id }

          example_request 'XLSX export all users who participated in a project' do
            expect(status).to eq 200
            xlsx_hash = XlsxService.new.xlsx_to_hash_array RubyXL::Parser.parse_buffer(response_body).stream
            expect(xlsx_hash.pluck('id')).to contain_exactly(@participant1.id, @participant2.id)
          end
        end

        describe 'as project manager' do
          before do
            @project = create(:project)
            @project_manager = create(:project_moderator, projects: [@project])
            @participant1 = create(:user)
            @participant2 = create(:user)

            # Create participation data
            create(:idea, project: @project, author: @participant1)
            create(:idea, project: @project, author: @participant2)

            # Mock ParticipantsService to return project participants
            allow_any_instance_of(ParticipantsService).to receive(:project_participants)
              .with(@project)
              .and_return(User.where(id: [@participant1.id, @participant2.id]))

            header_token_for @project_manager
          end

          let(:project) { @project.id }

          example 'Project manager can export users from their project', document: false do
            do_request
            expect(status).to eq 200
            xlsx_hash = XlsxService.new.xlsx_to_hash_array RubyXL::Parser.parse_buffer(response_body).stream
            expect(xlsx_hash.length).to eq 2
          end
        end

        describe 'security tests' do
          before do
            @project = create(:project)
            @other_project = create(:project)
            @project_manager = create(:project_moderator, projects: [@project])
            @normal_user = create(:user)
            @participant1 = create(:user)
            @participant2 = create(:user)

            # Create participation data for both projects
            create(:idea, project: @project, author: @participant1)
            create(:idea, project: @other_project, author: @participant2)

            # Mock ParticipantsService for both projects
            allow_any_instance_of(ParticipantsService).to receive(:project_participants)
              .with(@project)
              .and_return(User.where(id: [@participant1.id]))
            allow_any_instance_of(ParticipantsService).to receive(:project_participants)
              .with(@other_project)
              .and_return(User.where(id: [@participant2.id]))
          end

          context 'as normal user' do
            before do
              header_token_for @normal_user
            end

            let(:project) { @project.id }

            example 'Normal user cannot export users from any project', document: false do
              do_request
              expect(status).to eq 401
            end
          end

          context 'as project manager accessing other project' do
            before do
              header_token_for @project_manager
            end

            let(:project) { @other_project.id }

            example 'Project manager cannot export users from projects they do not moderate', document: false do
              do_request
              expect(status).to eq 401
            end
          end

          context 'without project parameter (general export)' do
            before do
              header_token_for @project_manager
            end

            example 'Project manager cannot export all users without project filter', document: false do
              do_request
              expect(status).to eq 401
            end
          end
        end

        describe do
          before do
            @users = create_list(:user, 10)
            @group = create(:group)
            @selected = @users.shuffle.take(4)
          end

          let(:users) { @selected.map(&:id) }

          example_request 'XLSX export all users given a list of user ids' do
            expect(status).to eq 200
            xlsx_hash = XlsxService.new.xlsx_to_hash_array RubyXL::Parser.parse_buffer(response_body).stream
            expect(xlsx_hash.pluck('id')).to match_array @selected.map(&:id)
          end
        end

        describe do
          before do
            @users = create_list(:user, 10)
            @group = create(:group)
            @members = @users.shuffle.take(4)
            @selected = @users.shuffle.take(4)
            @members.each do |usr|
              create(:membership, user: usr, group: @group)
            end
          end

          let(:group) { @group.id }
          let(:users) { @selected.map(&:id) }

          example 'XLSX export all users by filtering on both group and user ids', document: false do
            do_request
            expect(status).to eq 200
            xlsx_hash = XlsxService.new.xlsx_to_hash_array RubyXL::Parser.parse_buffer(response_body).stream
            expect(xlsx_hash.pluck('id')).to match_array(@members.map(&:id) & @selected.map(&:id))
          end
        end
      end

      get 'web_api/v1/users/:id' do
        let(:user) { create(:user) }
        let(:id) { user.id }

        example 'Get a user by ID' do
          create_list(:follower, 2, user: user)
          create(:follower)

          do_request

          assert_status 200
          json_response = json_parse response_body
          expect(json_response.dig(:data, :attributes)).to have_key(:blocked)
          expect(json_response.dig(:data, :attributes)).to have_key(:block_start_at)
          expect(json_response.dig(:data, :attributes)).to have_key(:block_end_at)
          expect(json_response.dig(:data, :attributes)).to have_key(:block_reason)
          expect(json_response.dig(:data, :attributes, :followings_count)).to eq 2
        end
      end

      get 'web_api/v1/users/blocked_count' do
        example 'Get count of blocked users' do
          create_list(:user, 2, block_end_at: 5.days.from_now)

          do_request

          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :attributes, :count)).to eq 2
        end
      end

      get 'web_api/v1/users/email_bounced_count' do
        example 'Get count of users whose email bounced' do
          create_list(:user, 2, email_bounced_at: 1.day.ago)
          create(:user)

          do_request

          expect(status).to eq 200
          expect(response_data.dig(:attributes, :count)).to eq 2
        end
      end

      patch 'web_api/v1/users/:id/block' do
        with_options scope: 'user' do
          parameter :block_reason, 'Reason for blocking & any additional information', required: false
        end
        ValidationErrorHelper.new.error_fields(self, User)

        context 'when user blocking is enabled' do
          before do
            settings = AppConfiguration.instance.settings
            settings['user_blocking'] = { 'enabled' => true, 'allowed' => true, 'duration' => 90 }
            AppConfiguration.instance.update!(settings: settings)
          end

          let!(:user) { create(:user) }
          let!(:id) { user.id }

          example 'Block a user using a null value for block_reason' do
            do_request user: { block_reason: nil }

            expect(status).to eq 200
            json_response = json_parse(response_body)
            expect(json_response.dig(:data, :attributes, :blocked)).to be true
          end

          example 'Block a user and provide a reason' do
            do_request user: { block_reason: 'reason' }

            expect(status).to eq 200
            json_response = json_parse(response_body)
            expect(json_response.dig(:data, :attributes, :blocked)).to be true
          end
        end
      end

      patch 'web_api/v1/users/:id/unblock' do
        let!(:user) { create(:user, block_end_at: 5.days.from_now) }
        let!(:id) { user.id }

        example 'unblock a user' do
          do_request

          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :attributes, :blocked)).to be false
        end
      end

      patch 'web_api/v1/users/:id' do
        with_options scope: 'user' do
          parameter :first_name, 'User full name'
          parameter :last_name, 'User full name'
          parameter :password, 'Password'
          parameter :locale, 'Locale. Should be one of the tenants locales'
          parameter :avatar, 'Base64 encoded avatar image'
          parameter :roles, 'Roles array, only allowed when admin'
          parameter :bio_multiloc, 'A little text, allowing the user to describe herself. Multiloc and non-html'
          parameter :custom_field_values, 'An object that can only contain keys for custom fields for users'
        end
        ValidationErrorHelper.new.error_fields(self, User)

        let(:id) { @user.id }
        let(:first_name) { 'Edmond' }

        describe 'early access' do
          # Stand-ins for whatever is in early access at the time: the registry is
          # stubbed, so only the tier each name is offered in matters here.
          let(:feature) { 'spaces' }
          let(:internal_feature) { 'project_planning_calendar' }

          before do
            allow(AppConfiguration::Settings).to receive(:early_access_tiers)
              .and_return({ feature => 'general', internal_feature => 'internal' })
          end

          example 'Opt into an early access feature' do
            do_request(user: { early_access_opt_ins: [feature] })

            assert_status 200
            expect(response_data.dig(:attributes, :early_access_opt_ins)).to eq [feature]
            expect(@user.reload.early_access_opt_ins).to eq [feature]
          end

          example 'Opt out of an early access feature again', document: false do
            @user.update!(early_access_opt_ins: [feature])
            do_request(user: { early_access_opt_ins: [] })

            assert_status 200
            expect(@user.reload.early_access_opt_ins).to eq []
          end

          example '[error] Opt into a feature that is not in early access', document: false do
            do_request(user: { early_access_opt_ins: ['analysis'] })

            assert_status 422
            expect(@user.reload.early_access_opt_ins).to eq []
          end

          example '[error] Opt into a feature reserved for Go Vocal staff', document: false do
            do_request(user: { early_access_opt_ins: [internal_feature] })

            assert_status 422
            expect(@user.reload.early_access_opt_ins).to eq []
          end

          example 'Opt into a Go Vocal only feature as a Go Vocal admin', document: false do
            govocal_admin = create(:super_admin)
            header_token_for govocal_admin
            do_request(id: govocal_admin.id, user: { early_access_opt_ins: [internal_feature] })

            assert_status 200
            expect(govocal_admin.reload.early_access_opt_ins).to eq [internal_feature]
          end

          example 'Silently ignore opting another admin into an early access feature', document: false do
            other_admin = create(:admin)
            do_request(id: other_admin.id, user: { early_access_opt_ins: [feature] })

            assert_status 200
            expect(other_admin.reload.early_access_opt_ins).to eq []
          end

          example "Does not report another admin's opt-ins", document: false do
            other_admin = create(:admin, early_access_opt_ins: [feature])
            do_request(id: other_admin.id)

            assert_status 200
            expect(response_data[:attributes]).not_to have_key(:early_access_opt_ins)
          end
        end

        describe do
          let(:custom_field_values) { { birthyear: 1984 } }
          let(:project) { create(:single_phase_ideation_project, phase_attrs: { with_permissions: true }) }

          before do
            old_timers = create(:smart_group, rules: [
              {
                ruleType: 'custom_field_number',
                customFieldId: create(:custom_field_number, title_multiloc: { 'en' => 'Birthyear?' }, key: 'birthyear', code: 'birthyear').id,
                predicate: 'is_smaller_than_or_equal',
                value: 1988
              }
            ])

            project.phases.first.permissions.find_by(action: 'posting_idea')
              .update!(permitted_by: 'users', groups: [old_timers])
          end

          context 'on a resident' do
            let(:resident) { create(:user, email: 'original@email.com') }
            let(:id) { resident.id }
            let(:roles) { [type: 'admin'] }

            example_request 'Make the user (resident) admin' do
              assert_status 200
              json_response = json_parse response_body
              expect(json_response.dig(:data, :id)).to eq id
              expect(json_response.dig(:data, :attributes, :roles)).to eq [{ type: 'admin' }]
            end

            context 'with limited seats' do
              before do
                config = AppConfiguration.instance
                config.settings['core']['maximum_admins_number'] = 2
                config.settings['core']['additional_admins_number'] = 0
                config.save!
              end

              context 'when limit is reached' do
                before { create(:admin) } # to reach limit of 2

                example 'Increments additional seats', document: false do
                  do_request
                  assert_status 200
                  expect(AppConfiguration.instance.settings['core']['additional_admins_number']).to eq(1)
                end
              end

              example 'Does not increment additional seats if limit is not reached', document: false do
                do_request
                assert_status 200
                expect(AppConfiguration.instance.settings['core']['additional_admins_number']).to eq(0)
              end
            end

            describe 'profanity in user fields' do
              let(:bio_multiloc) { { en: 'I am a big fucking twat' } }

              example 'profanity is allowed if extended blocking is not enabled', document: false do
                config = AppConfiguration.instance
                config.settings['blocking_profanity'] = { allowed: true, enabled: true, extended_blocking: false }
                config.save!
                do_request
                assert_status 200
              end

              example '[error] profanity is NOT allowed if extended blocking is enabled', document: false do
                config = AppConfiguration.instance
                config.settings['blocking_profanity'] = { allowed: true, enabled: true, extended_blocking: true }
                config.save!
                do_request
                assert_status 422
              end
            end
          end

          context 'on a folder moderator' do
            let(:folder) { create(:project_folder) }
            let(:moderator) { create(:project_folder_moderator, project_folders: [folder]) }
            let(:id) { moderator.id }
            let(:roles) { moderator.roles + [{ 'type' => 'admin' }] }

            example_request 'Make the user (folder moderator) admin' do
              assert_status 200
              json_response = json_parse response_body
              expect(json_response.dig(:data, :id)).to eq id
              expect(json_response.dig(:data, :attributes, :roles)).to include({ type: 'admin' })
            end
          end

          context 'on an admin' do
            let(:user) { create(:admin) }
            let(:id) { user.id }
            let(:roles) { [{ type: 'admin', project_reviewer: true }] }

            example_request 'Make the admin a project reviewer' do
              assert_status 200

              expect(response_data[:id]).to eq(id)
              expect(response_data.dig(:attributes, :roles)).to match [{ type: 'admin', project_reviewer: true }]
              expect(user.reload.roles).to match [{ 'type' => 'admin', 'project_reviewer' => true }]
            end
          end

          context 'on a super admin' do
            let(:super_admin) { create(:super_admin) }
            let(:id) { super_admin.id }
            let(:password) { 'An0ther-Passw0rd!' }

            example '[error] Change the password of a super admin', document: false do
              expect { do_request }.not_to(change { super_admin.reload.password_digest })
              assert_status 401
            end
          end

          context 'on a resident with a staff address' do
            let(:staff_user) { create(:user, email: 'staff@govocal.com') }
            let(:id) { staff_user.id }
            let(:roles) { [type: 'admin'] }

            example_request 'Make the user (staff address) admin', document: false do
              assert_status 200
              expect(staff_user.reload.super_admin?).to be true
            end
          end

          context 'on another user, with a password' do
            let(:resident) { create(:user) }
            let(:id) { resident.id }
            let(:password) { 'An0ther-Passw0rd!' }

            example 'Ignores the password', document: false do
              expect { do_request }.not_to(change { resident.reload.password_digest })
              assert_status 200
            end
          end
        end
      end

      get 'web_api/v1/users/:id/participation_stats' do
        let(:target_user) { create(:user) }
        let(:id) { target_user.id }

        example 'Get participation stats for a user' do
          # Optimization: Eliminates cascades partially
          create_default(:single_phase_ideation_project)
          create_default(:idea_status)

          ideas = create_list(:idea, 3, author: target_user, publication_status: 'published')
          ideas.each { |idea| create(:reaction, user: target_user, reactable: idea) }
          create_list(:comment, 2, author: target_user, publication_status: 'published')
          create(:basket, user: target_user, submitted_at: Time.current)
          create(:poll_response, user: target_user)
          create(:volunteer, user: target_user)
          create(:event_attendance, attendee: target_user)

          do_request

          assert_status 200
          expect(json_parse(response_body).dig(:data, :attributes)).to include(
            ideas_count: 3,
            comments_count: 2,
            reactions_count: 3,
            baskets_count: 1,
            poll_responses_count: 1,
            volunteers_count: 1,
            event_attendances_count: 1
          )
        end

        example 'Does not count unpublished ideas' do
          create(:idea, author: target_user, publication_status: 'published')
          create(:idea, author: target_user, publication_status: 'draft')

          do_request

          assert_status 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :attributes, :ideas_count)).to eq 1
        end
      end

      get 'web_api/v1/users/check_if_exceeds_seats' do
        let(:user_id) { create(:user).id }
        let(:seat_type) { 'moderator' }

        example 'Check if user exceeds seat limits' do
          do_request(user_id:, seat_type:)

          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :attributes, :value)).to be(false)
        end
      end

      get 'web_api/v1/users/me/ping' do
        parameter :admin, 'Whether the user is on an admin route', required: false
        context 'normal route' do
          example_request 'Ping as an admin' do
            assert_status 200
          end

          example 'Ping returns when the session expires', document: false do
            token = AuthToken::AuthToken.new(payload: @user.to_token_payload.merge(exp: 2.hours.from_now.to_i)).token
            header 'Cookie', "#{AuthToken::Cookie::NAME}=#{token}"

            do_request
            assert_status 200
            expect(json_response_body[:expires_at]).to eq(JWT.decode(token, nil, false).first['exp'])
          end
        end

        context 'admin route' do
          let(:admin) { true }

          example_request 'Ping as an admin with admin param' do
            assert_status 200
          end
        end
      end
    end

    context 'when non-admin' do
      get 'web_api/v1/users' do
        with_options scope: :page do
          parameter :number, 'Page number'
          parameter :size, 'Number of users per page'
        end
        example 'Get all users as non-admin', document: false do
          do_request
          assert_status 401
        end
      end

      get 'web_api/v1/users/seats' do
        example_request '[error] Get number of admin seats when current user is not admin' do
          expect(status).to eq 401
        end
      end

      get 'web_api/v1/users/:id' do
        let(:id) { @user.id }

        example_request 'Get one user by id' do
          do_request
          expect(status).to eq 200
          json_response = json_parse response_body
          expect(json_response.dig(:data, :attributes, :highest_role)).to eq 'user'
        end
      end

      get 'web_api/v1/users/:id' do
        let(:user) do
          user = create(:user)
          create(:idea, author: user) # without participation the user cannot be found by non-admins
          user
        end
        let(:id) { user.id }

        example_request 'Get a user by id does not include user block data' do
          expect(status).to eq 200
          json_response = json_parse response_body
          expect(json_response.dig(:data, :attributes)).not_to have_key(:blocked)
          expect(json_response.dig(:data, :attributes)).not_to have_key(:block_start_at)
          expect(json_response.dig(:data, :attributes)).not_to have_key(:block_end_at)
          expect(json_response.dig(:data, :attributes)).not_to have_key(:block_reason)
        end
      end

      get 'web_api/v1/users/:id' do
        let(:id) { @user.id }

        example 'Get the authenticated user exposes the email field', document: false do
          do_request
          json_response = json_parse response_body
          expect(json_response.dig(:data, :attributes, :email)).to eq @user.email
        end
      end

      get 'web_api/v1/users/by_invite/:token' do
        let!(:invite) { create(:invite) }
        let(:token) { invite.token }

        example_request 'Get a user by invite' do
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :id)).to eq invite.invitee.id
          expect(json_response.dig(:data, :attributes, :email)).to eq invite.invitee.email
        end

        describe do
          let(:token) { 'n0ns3ns3' }

          example '[error] Get an unexisting user by invite token', document: false do
            do_request
            expect(status).to eq 404
          end
        end
      end

      get 'web_api/v1/users/me' do
        example_request 'Get the authenticated user' do
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :id)).to eq(@user.id)
          expect(json_response.dig(:data, :attributes, :verified)).to be false
        end
      end

      get 'web_api/v1/users/blocked_count' do
        example_request 'Get count of blocked users' do
          expect(status).to eq 401
        end
      end

      get 'web_api/v1/users/email_bounced_count' do
        example_request '[error] Get count of users whose email bounced' do
          assert_status :unauthorized
        end
      end

      get 'web_api/v1/users/:id/participation_stats' do
        let(:other_user) { create(:user) }
        let(:id) { other_user.id }

        example_request "[error] cannot access another user's participation stats" do
          assert_status :unauthorized
        end
      end

      put 'web_api/v1/users/:id' do
        with_options scope: 'user' do
          parameter :first_name, 'User full name'
          parameter :last_name, 'User full name'
          parameter :new_email, 'E-mail address'
          parameter :password, 'Password'
          parameter :locale, 'Locale. Should be one of the tenants locales'
          parameter :avatar, 'Base64 encoded avatar image'
          parameter :onboarding, 'Onboarding parameters'
          parameter :roles, 'Roles array, only allowed when admin'
          parameter :bio_multiloc, 'A little text, allowing the user to describe herself. Multiloc and non-html'
          parameter :custom_field_values, 'An object that can only contain keys for custom fields for users'
        end
        ValidationErrorHelper.new.error_fields(self, User)

        let(:id) { @user.id }
        let(:first_name) { 'Edmond' }

        describe do
          let(:custom_field_values) { { birthyear: 1984 } }
          let(:project) { create(:single_phase_ideation_project) }
          let(:onboarding) { { topics_and_areas: 'satisfied' } }

          example_request 'Update a user' do
            assert_status 200
            expect(response_data.dig(:attributes, :first_name)).to eq first_name
            expect(response_data.dig(:attributes, :onboarding)).to eq onboarding
          end
        end

        example 'Update a user who stores an "Other" text for a question without an "Other" option', document: false do
          field = create(:custom_field_select, key: 'pet')
          create(:custom_field_option, custom_field: field, key: 'cat')
          create(:custom_field_answer, answerable: @user, custom_field: field, value: 'cat')
          create(:custom_field_answer, answerable: @user, key: 'pet_other', custom_field: field, value: 'A ferret')

          do_request

          assert_status 200
          expect(response_data.dig(:attributes, :first_name)).to eq first_name
          expect(@user.reload.answer_for_key('pet_other').value).to eq 'A ferret'
        end

        describe do
          example "Set a user's custom field values" do
            cf = create(:custom_field)
            do_request(user: { custom_field_values: { cf.key => 'somevalue' } })
            json_response = json_parse(response_body)
            expect(json_response.dig(:data, :attributes, :custom_field_values, cf.key.to_sym)).to eq 'somevalue'
          end

          example "Clear out a user's custom field value if set to nil" do
            cf = create(:custom_field)
            cf2 = create(:custom_field)
            create(:custom_field_answer, answerable: @user, custom_field: cf, value: 'somevalue')

            do_request(user: { custom_field_values: {
              cf.key => nil,
              cf2.key => 'another_value'
            } })

            expect(response_status).to eq 200
            expect(@user.reload.custom_field_answers.pluck(:key, :value)).to contain_exactly(
              [cf2.key, 'another_value']
            )
          end

          example "Add to user's existing custom field values" do
            cf = create(:custom_field)
            cf2 = create(:custom_field)
            create(:custom_field_answer, answerable: @user, custom_field: cf, value: 'somevalue')

            do_request(user: { custom_field_values: { cf2.key => 'another_value' } })
            expect(response_status).to eq 200
            expect(@user.reload.custom_field_answers.pluck(:key, :value)).to contain_exactly(
              [cf.key, 'somevalue'],
              [cf2.key, 'another_value']
            )
          end

          example "Replace a user's existing custom field value" do
            cf = create(:custom_field)
            cf2 = create(:custom_field)
            create(:custom_field_answer, answerable: @user, custom_field: cf, value: 'somevalue')

            do_request(user: { custom_field_values: {
              cf.key => 'new_value',
              cf2.key => 'another_value'
            } })

            expect(response_status).to eq 200
            expect(@user.reload.custom_field_answers.pluck(:key, :value)).to contain_exactly(
              [cf.key, 'new_value'],
              [cf2.key, 'another_value']
            )
          end

          example 'Cannot modify values of hidden custom fields' do
            cf = create(:custom_field, hidden: true, enabled: true)
            some_value = 'some_value'
            create(:custom_field_answer, answerable: @user, custom_field: cf, value: some_value)

            do_request(user: { custom_field_values: { cf.key => 'another_value' } })
            json_response = json_parse(response_body)

            expect(json_response.dig(:data, :attributes, :custom_field_values)).not_to include(cf.key.to_sym)
            expect(@user.reload.answer_for_key(cf.key)&.value).to eq(some_value)
          end

          example 'Can modify values of disabled custom fields' do
            cf = create(:custom_field, hidden: false, enabled: false)
            some_value = 'some_value'
            create(:custom_field_answer, answerable: @user, custom_field: cf, value: some_value)

            do_request(user: { custom_field_values: { cf.key => 'another_value' } })
            json_response = json_parse(response_body)

            expect(json_response.dig(:data, :attributes, :custom_field_values)).to include(cf.key.to_sym)
            expect(@user.reload.answer_for_key(cf.key)&.value).to eq('another_value')
          end

          # To allow for custom fields to be required or not depending on the action
          example 'Allow update if custom fields are changed but required fields are not present', document: false do
            cf = create(:custom_field)
            cf_req = create(:custom_field, required: true)

            do_request(user: { custom_field_values: { cf.key => 'some_value' } })
            json_response = json_parse(response_body)

            assert_status 200
            expect(json_response.dig(:data, :attributes, :custom_field_values, cf.key.to_sym)).to eq 'some_value'
            expect(json_response.dig(:data, :attributes, :custom_field_values, cf_req.key.to_sym)).to be_nil
          end
        end

        describe 'when user_avatars is enabled' do
          before { SettingsService.new.activate_feature!('user_avatars') }

          example 'The user avatar can be removed' do
            @user.update!(avatar: Rails.root.join('spec/fixtures/male_avatar_1.jpg').open)
            expect(@user.reload.avatar_url).to be_present
            do_request user: { avatar: nil }
            expect(@user.reload.avatar_url).to be_nil
          end
        end

        describe 'when user_avatars is disabled' do
          before do
            SettingsService.new.deactivate_feature!('gravatar_avatars')
            SettingsService.new.deactivate_feature!('user_avatars')
          end

          example 'The user avatar can be removed' do
            @user.update!(avatar: Rails.root.join('spec/fixtures/male_avatar_1.jpg').open)
            expect(@user.reload.avatar_url).to be_present
            do_request user: { avatar: nil }
            expect(@user.reload.avatar_url).to be_nil
          end

          example 'The user avatar cannot be updated', document: false do
            @user.remove_avatar!
            avatar = png_image_as_base64('lorem-ipsum.jpg')
            do_request(user: { avatar: avatar })
            expect(@user.reload.avatar).to be_blank
          end
        end

        describe do
          before do
            AppConfiguration.instance.settings['id_config'] = { allowed: true, enabled: true, id_methods: [{ name: 'franceconnect' }] }
            AppConfiguration.instance.save!
          end

          let(:cf) { create(:custom_field) }
          let(:birthyear_cf) { create(:custom_field_birthyear) }
          let(:custom_field_values) do
            {
              cf.key => 'new value',
              birthyear_cf.key => birthyear
            }
          end
          let(:first_name) { 'Raymond' }
          let(:last_name) { 'Betancourt' }
          let(:locale) { 'fr-FR' }
          let(:birthyear) { 1969 }

          example "Can't change some attributes of a user verified with FranceConnect", document: false do
            create(:verification, method_name: 'franceconnect', user: @user)
            create(:custom_field_answer, answerable: @user, custom_field: cf, value: 'original value')
            create(:custom_field_answer, answerable: @user, custom_field: birthyear_cf, value: 1950)
            do_request
            expect(response_status).to eq 200
            @user.reload
            expect(@user.answer_for_key(cf.key)&.value).to eq 'new value'
            expect(@user.first_name).not_to eq first_name
            expect(@user.last_name).not_to eq last_name
          end

          example 'Can change many attributes of a user verified with FranceConnect', document: false do
            create(:verification, method_name: 'franceconnect', user: @user)
            do_request
            expect(response_status).to eq 200
            @user.reload
            expect(@user.locale).to eq locale
            expect(@user.answer_for_code('birthyear')&.value).to eq birthyear
          end
        end

        describe do
          before do
            allow_test_id_methods
            AppConfiguration.instance.settings['id_config'] = { allowed: true, enabled: true, id_methods: [{ name: 'bogus' }] }
            AppConfiguration.instance.save!
          end

          let(:cf) { create(:custom_field) }
          let(:gender_cf) { create(:custom_field_gender) }
          let(:custom_field_values) do
            {
              cf.key => 'new value',
              gender_cf.key => 'female'
            }
          end

          example "Can't change gender of a user verified with Bogus", document: false do
            create(:verification, method_name: 'bogus', user: @user)
            create(:custom_field_answer, answerable: @user, custom_field: cf, value: 'original value')
            create(:custom_field_answer, answerable: @user, custom_field: gender_cf, value: 'male')
            do_request
            expect(response_status).to eq 200
            @user.reload
            expect(@user.answer_for_key(cf.key)&.value).to eq 'new value'
            expect(@user.answer_for_key(gender_cf.key)&.value).to eq 'male'
          end
        end

        describe 'updating the user name when user has no first or last name yet' do
          let(:user) { create(:user, first_name: nil, last_name: nil) }
          let(:id) { user.id }
          let(:first_name) { 'NewFirstName' }
          let(:last_name) { 'NewLastName' }

          before do
            header_token_for user
          end

          example_request 'Updates user name and slug' do
            assert_status 200
            expect(user.reload.first_name).to eq 'NewFirstName'
            expect(user.reload.last_name).to eq 'NewLastName'
            expect(user.reload.slug).to eq 'newfirstname-newlastname'
          end

          # The slug is built from the request here, not from the stored name.
          context 'when the name carries markup' do
            let(:first_name) { '<b>NewFirstName</b>' }

            example_request 'Keeps the markup out of both the name and the slug', document: false do
              assert_status 200
              expect(user.reload.first_name).to eq 'NewFirstName'
              expect(user.reload.slug).to eq 'newfirstname-newlastname'
            end
          end
        end
      end

      post 'web_api/v1/users/update_password' do
        with_options scope: :user do
          parameter :current_password, required: true
          parameter :password, required: true
        end
        describe do
          let(:current_password) { 'test_current_password' }
          let(:password) { 'test_new_password' }

          example_request 'update password with wrong current password' do
            expect(response_status).to eq 422
            json_response = json_parse(response_body)
            expect(json_response[:errors][:current_password][0][:error]).to eq 'invalid'
          end
        end

        describe do
          let(:current_password) { 'democracy2.0' }
          let(:password) { 'test_new_password' }

          example_request 'update password with correct current password' do
            @user.reload
            expect(response_status).to eq 200
            expect(BCrypt::Password.new(@user.password_digest)).to be_is_password('test_new_password')

            # Resets the JWT cookie by setting a new token expiry key, so that old tokens are invalidated after password change
            expect(auth_token_from_response_cookie).to be_present
            expect(@user.token_expiry_key).not_to be_nil
          end
        end

        describe do
          let(:current_password) { '' }
          let(:password) { 'test_new_password' }

          example_request 'update password when not providing existing password' do
            expect(response_status).to eq 422
            json_response = json_parse(response_body)
            expect(json_response[:errors][:current_password][0][:error]).to eq 'invalid'
          end
        end

        describe do
          let(:current_password) { '' }
          let(:password) { 'test_new_password' }

          before do
            @user.update!(password: nil)
          end

          example_request 'update password when no existing password (passwordless or sso user)' do
            @user.reload
            expect(response_status).to eq 200
            expect(BCrypt::Password.new(@user.password_digest)).to be_is_password('test_new_password')
          end
        end
      end

      delete 'web_api/v1/users/:id' do
        parameter :delete_participation_data, <<~DESC.squish, required: false
          When true, permanently deletes all participation data associated with the user
          instead of anonymizing it (default: false).
        DESC
        parameter :ban_email, <<~DESC.squish, required: false
          When true, bans the user's email address from future registrations (default: false).
        DESC
        parameter :ban_reason, 'Reason for banning the email (optional, only used when ban_email is true)', required: false

        let(:id) { @subject_user.id }

        before do
          @user.update!(roles: [{ type: 'admin' }])
          header_token_for @user # role change invalidates the earlier token; re-authenticate
          @subject_user = create(:admin)
        end

        example_request 'Delete a user' do
          expect(response_status).to eq 200
          expect { User.find(id) }.to raise_error(ActiveRecord::RecordNotFound)
        end

        describe 'with delete_participation_data parameter' do
          example 'Delete a user and their participation data' do
            idea = create(:idea, author: @subject_user)
            comment = create(:comment, author: @subject_user)
            reaction = create(:reaction, user: @subject_user)
            event_attendee = create(:event_attendance, attendee: @subject_user)
            basket = create(:basket, user: @subject_user)
            volunteer = create(:volunteer, user: @subject_user)
            poll_response = create(:poll_response, user: @subject_user)

            do_request(delete_participation_data: true)

            expect(response_status).to eq 200

            expect { User.find(id) }.to raise_error(ActiveRecord::RecordNotFound)
            expect { Idea.find(idea.id) }.to raise_error(ActiveRecord::RecordNotFound)
            expect { Reaction.find(reaction.id) }.to raise_error(ActiveRecord::RecordNotFound)
            expect { Events::Attendance.find(event_attendee.id) }.to raise_error(ActiveRecord::RecordNotFound)
            expect { Basket.find(basket.id) }.to raise_error(ActiveRecord::RecordNotFound)
            expect { Volunteering::Volunteer.find(volunteer.id) }.to raise_error(ActiveRecord::RecordNotFound)
            expect { Polls::Response.find(poll_response.id) }.to raise_error(ActiveRecord::RecordNotFound)

            # Comments are soft-deleted to preserve thread structure
            expect(Comment.find(comment.id).publication_status).to eq('deleted')
          end
        end

        describe 'with ban_email parameter' do
          example 'Delete a user and ban their email' do
            do_request(ban_email: true, ban_reason: 'Spam account')

            expect(response_status).to eq 200
            expect(EmailBan.banned?(@subject_user.email)).to be true
          end
        end

        example 'Deleting another user keeps the admin signed in', document: false do
          do_request

          expect(response_status).to eq 200
          expect(auth_cookie_header).to be_nil
        end
      end

      delete 'web_api/v1/users/:id' do
        let(:id) { @user.id }

        example 'Delete your own account' do
          do_request

          expect(response_status).to eq 200
          expect { User.find(id) }.to raise_error(ActiveRecord::RecordNotFound)
          expect(auth_cookie_header).to match(/\A#{AuthToken::Cookie::NAME}=;/o)
        end

        context 'when signed in through an SSO provider that supports logout' do
          let(:logout_url) { 'https://sso.example.com/logout' }

          before do
            token = AuthToken::AuthToken.new(
              payload: @user.to_token_payload.merge(provider: 'franceconnect', logout_supported: true)
            ).token
            header 'Cookie', "#{AuthToken::Cookie::NAME}=#{token}"

            allow_any_instance_of(AuthenticationService)
              .to receive(:logout_url).with('franceconnect', @user).and_return(logout_url)
          end

          example 'Delete your own account and get the URL to sign out at the SSO provider' do
            do_request

            expect(response_status).to eq 200
            expect(json_response_body[:logout_url]).to eq(logout_url)
            expect { User.find(id) }.to raise_error(ActiveRecord::RecordNotFound)
            expect(auth_cookie_header).to match(/\A#{AuthToken::Cookie::NAME}=;/o)
          end
        end
      end

      get 'web_api/v1/users/:id/ideas_count' do
        let(:id) { @user.id }

        example 'Get the number of ideas published by one user' do
          create(:idea_status_proposed)
          create(:idea, author: @user)
          create(:idea)
          create(:idea, author: @user, publication_status: 'draft')
          survey_project = create(:single_phase_native_survey_project)
          create(:idea, author: @user, project: survey_project, creation_phase: survey_project.phases.first)
          do_request
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :attributes, :count)).to eq 1
        end
      end

      get 'web_api/v1/users/:id/comments_count' do
        let(:id) { @user.id }

        example 'Get the number of comments posted by one user' do
          create(:comment)
          create(:comment, author: @user, idea: create(:idea))
          create(:comment, author: @user, idea: create(:idea))
          create(:comment, author: @user, publication_status: 'deleted')
          do_request
          expect(status).to eq 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :attributes, :count)).to eq 2
        end
      end

      get 'web_api/v1/users/:id/participation_stats' do
        let(:id) { @user.id }

        example 'User can see their own participation stats' do
          create(:idea, author: @user, publication_status: 'published')

          do_request

          assert_status 200
          json_response = json_parse(response_body)
          expect(json_response.dig(:data, :attributes, :ideas_count)).to eq 1
        end
      end

      get 'web_api/v1/users/me/ping' do
        parameter :admin, 'Whether the user is on an admin route', required: false
        context 'normal route' do
          example_request 'Ping as a normal user' do
            assert_status 200
          end
        end

        context 'admin route' do
          let(:admin) { true }

          example_request 'Ping as a normal user with admin param' do
            assert_status 403
          end
        end
      end
    end

    context 'when project moderator' do
      before do
        project = create(:project)
        @user.update!(roles: [{ type: 'project_moderator', project_id: project.id }])
        header_token_for @user # role change invalidates the earlier token; re-authenticate
      end

      get 'web_api/v1/users' do
        parameter :sort, 'Sort users', required: false

        using RSpec::Parameterized::TableSyntax

        where(:sort_param) { [['email'], ['-email']] }

        with_them do
          let(:sort) { sort_param }

          example 'List users sorted by email without permission to view private attributes', document: false do
            create_list(:user, 2)

            do_request

            assert_status 200
            expect(response_data).not_to be_empty
          end
        end
      end

      get 'web_api/v1/users/me/ping' do
        parameter :admin, 'Whether the user is on an admin route', required: false
        context 'normal route' do
          example_request 'Ping as a project moderator' do
            assert_status 200
          end
        end

        context 'admin route' do
          let(:admin) { true }

          example_request 'Ping as a project moderator with admin param' do
            assert_status 200
          end
        end
      end
    end
  end
end
