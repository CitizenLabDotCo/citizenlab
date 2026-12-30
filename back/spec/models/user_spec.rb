# frozen_string_literal: true

require 'rails_helper'

RSpec.describe User do
  describe 'Default factory' do
    it 'is valid' do
      expect(build(:user)).to be_valid
    end
  end

  describe 'associations' do
    subject(:user) { build(:user) }

    it { is_expected.to have_many(:ideas).dependent(:nullify) }
    it { is_expected.to have_many(:idea_imports).dependent(:nullify) }
    it { is_expected.to have_many(:comments).dependent(:nullify) }
    it { is_expected.to have_many(:internal_comments).dependent(:nullify) }
    it { is_expected.to have_many(:official_feedbacks).dependent(:nullify) }
    it { is_expected.to have_many(:reactions).dependent(:nullify) }
    it { is_expected.to have_many(:event_attendances).class_name('Events::Attendance').dependent(:destroy) }
    it { is_expected.to have_many(:attended_events).through(:event_attendances).source(:event) }
    it { is_expected.to have_many(:requested_project_reviews).class_name('ProjectReview').with_foreign_key('requester_id').dependent(:nullify) }
    it { is_expected.to have_many(:assigned_project_reviews).class_name('ProjectReview').with_foreign_key('reviewer_id').dependent(:nullify) }
    it { is_expected.to have_many(:jobs_trackers).class_name('Jobs::Tracker').with_foreign_key('owner_id').dependent(:nullify) }
    it { is_expected.to have_many(:files).class_name('Files::File').with_foreign_key('uploader_id').dependent(:nullify) }
    it { is_expected.to have_many(:claim_tokens).with_foreign_key('pending_claimer_id').dependent(:destroy) }
    it { is_expected.to have_many(:idea_exposures).dependent(:destroy) }
    it { is_expected.to have_many(:scheduled_admin_publications).class_name('AdminPublication').with_foreign_key('scheduled_by_id').dependent(:nullify) }

    it 'nullifies idea import association' do
      idea_import = create(:idea_import, import_user: user)
      expect { user.destroy }.not_to raise_error
      expect(idea_import.reload.import_user).to be_nil
    end

    it 'nullifies manual_votes_last_updated_by association' do
      idea = create(:idea, manual_votes_last_updated_by: user)
      expect { user.destroy }.not_to raise_error
      expect(idea.reload.manual_votes_last_updated_by).to be_nil
    end

    it 'nullifies manual_voters_last_updated_by association' do
      phase = create(:phase, manual_voters_last_updated_by: user)
      expect { user.destroy }.not_to raise_error
      expect(phase.reload.manual_voters_last_updated_by).to be_nil
    end

    it 'destroys idea_exposures when user is deleted' do
      user.save!
      phase = create(:phase)
      idea = create(:idea, phases: [phase])
      idea_exposure = create(:idea_exposure, user: user, idea: idea, phase: phase)
      expect { user.destroy }.not_to raise_error
      expect { idea_exposure.reload }.to raise_error(ActiveRecord::RecordNotFound)
    end
  end

  describe '#as_json' do
    let(:user) { create(:user, reset_password_token: 'token') }

    it 'leaves out the credentials' do
      expect(user.as_json).to include('id' => user.id, 'email' => user.email)
      expect(user.as_json.keys).not_to include('password_digest', 'reset_password_token', 'token_expiry_key')
      expect([user].to_json).not_to include(user.password_digest)
    end
  end

  describe '.destroy_all_async' do
    before_all { create_list(:user, 2) }

    it 'enqueues a user-deletion job for each user by default' do
      expect { described_class.destroy_all_async }
        .to have_enqueued_job(DeleteUserJob).exactly(described_class.count).times
    end

    it 'enqueues a user-deletion job for each user in the given scope' do
      scope = described_class.where(id: described_class.first.id)
      expect { described_class.destroy_all_async(scope) }
        .to have_enqueued_job(DeleteUserJob).exactly(scope.count).times
    end

    context 'when a user already has a pending deletion job' do
      let(:schema_name) { Apartment::Tenant.current }
      let(:user) { described_class.first }

      def create_deletion_job(arguments, **attrs)
        attrs = { tenant_schema_name: schema_name }.merge(attrs)
        create(:que_job, active_job_class: 'DeleteUserJob', job_arguments: arguments, **attrs)
      end

      it 'does not enqueue a second job for that user' do
        create_deletion_job([user.id])

        expect { described_class.destroy_all_async }
          .not_to have_enqueued_job(DeleteUserJob).with(user.id, update_member_counts: false)
      end

      it 'still enqueues a job for the other users' do
        create_deletion_job([user.id])

        expect { described_class.destroy_all_async }
          .to have_enqueued_job(DeleteUserJob).exactly(described_class.count - 1).times
      end

      it 'recognizes a job that was enqueued with a user rather than a user id' do
        create_deletion_job([{ '_aj_globalid' => "gid://citizenlab/User/#{user.id}" }])

        expect { described_class.destroy_all_async }
          .to have_enqueued_job(DeleteUserJob).exactly(described_class.count - 1).times
      end

      it 'logs the users it skips' do
        create_deletion_job([user.id])
        allow(Rails.logger).to receive(:warn)

        described_class.destroy_all_async

        expect(Rails.logger).to have_received(:warn).with(/skipping 1 user/)
      end

      it 'still enqueues a job when the pending job belongs to another tenant' do
        create_deletion_job([user.id], tenant_schema_name: 'another_tenant')

        expect { described_class.destroy_all_async }
          .to have_enqueued_job(DeleteUserJob).exactly(described_class.count).times
      end

      it 'still enqueues a job when the existing job has finished or expired' do
        create_deletion_job([user.id], finished_at: Time.zone.now)
        create_deletion_job([described_class.last.id], expired_at: Time.zone.now)

        expect { described_class.destroy_all_async }
          .to have_enqueued_job(DeleteUserJob).exactly(described_class.count).times
      end
    end
  end

  describe 'generate_slug' do
    let(:user) { build(:user) }

    it 'generates a slug based on the first and last name' do
      user.update!(first_name: 'Not Really_%40)', last_name: '286^$&sluggable')
      expect(user.slug).to eq 'not-really-40-286-sluggable'
    end

    it 'does not generate a slug if an invited user' do
      invitee = create(:invited_user, first_name: nil, last_name: nil)
      expect(invitee.slug).to be_nil
    end
  end

  describe '#show_public_profile?' do
    let(:user) { create(:user) }

    before { create(:idea_status_proposed) }

    it 'returns false when user has no ideas or comments' do
      expect(user.show_public_profile?).to be false
    end

    it 'returns true when user has posted an idea in an ideation phase' do
      create(:idea, author: user)
      expect(user.show_public_profile?).to be true
    end

    it 'returns false when user has only posted anonymous ideas' do
      create(:idea, author: user, anonymous: true)
      expect(user.show_public_profile?).to be false
    end

    it 'returns true when user has posted an idea in a proposals phase' do
      create(:proposal, author: user)
      expect(user.show_public_profile?).to be true
    end

    it 'returns false when user has only posted anonymous ideas in a proposals phase' do
      create(:proposal, author: user, anonymous: true)
      expect(user.show_public_profile?).to be false
    end

    it 'returns false when user only has ideas in a native survey phase' do
      create(:native_survey_response, author: user)
      expect(user.show_public_profile?).to be false
    end

    it 'returns true when user has comments' do
      create(:comment, author: user)
      expect(user.show_public_profile?).to be true
    end

    it 'returns false when user has only posted anonymous comments' do
      create(:comment, author: user, anonymous: true)
      expect(user.show_public_profile?).to be false
    end

    it 'returns true when user has accepted a proposal co-sponsorship' do
      create(:cosponsorship, user: user, status: 'accepted')
      expect(user.show_public_profile?).to be true
    end

    it 'returns false when user only has a pending proposal co-sponsorship' do
      create(:cosponsorship, user: user, status: 'pending')
      expect(user.show_public_profile?).to be false
    end
  end

  describe 'creating an invited user' do
    it 'has correct linking between invite and invitee' do
      invitee = create(:invited_user)
      expect(invitee.invitee_invite.invitee.id).to eq invitee.id
    end
  end

  describe 'creating a light user - email & locale only' do
    it 'is valid' do
      u = described_class.new(email: 'test@test.com', locale: 'en')
      u.save!
      expect(u).to be_valid
    end
  end

  describe '.after_initialize' do
    it "stores new user's role" do
      user = build(:user)
      user.roles = [{ 'type' => 'admin' }]
      expect(user.highest_role_after_initialize).to eq(:user)
    end

    it "stores existing user's role" do
      create(:admin)
      user = described_class.first
      user.roles = [{ 'type' => 'project_moderator', 'project_id' => 1 }]
      expect(user.highest_role_after_initialize).to eq(:admin)
    end

    it 'does not store role if roles attributes is not loaded by AR' do
      create(:admin)
      user = described_class.select(:id).first
      expect(user.highest_role_after_initialize).to be_nil
    end
  end

  describe 'blocked?' do
    let!(:user1) { create(:user, block_end_at: 1.day.from_now) }
    let!(:user2) { create(:user, block_end_at: 5.minutes.ago) }
    let!(:user3) { create(:user, block_end_at: 5.days.from_now) }

    it 'Blocked users should be blocked for block duration' do
      expect(user1.blocked?).to be(true)
      expect(user2.blocked?).to be(false)
    end

    it "Blocked users 'blocked' status should be decoupled from user_blocking feature flag" do
      settings = AppConfiguration.instance.settings
      settings['user_blocking'] = { 'enabled' => false, 'allowed' => false, 'duration' => 90 }
      AppConfiguration.instance.update!(settings: settings)

      expect(user1.blocked?).to be(true)
      expect(user2.blocked?).to be(false)
    end

    it 'Only blocked users should be returned in scope :blocked' do
      blocked_users = described_class.all.blocked

      expect(blocked_users.count).to eq 2
      expect(blocked_users).to contain_exactly(user1, user3)
      expect(blocked_users).not_to include(user2)
    end
  end

  describe '#authenticate' do
    # Authentication ALWAYS requires a non-blank password matching the stored digest.
    # A user without a password (email-only, SSO or invited account) has no credential to log
    # in with, and a blank password is not a credential. These specs must never be relaxed:
    # every case below has to stay `false`, whatever the confirmation state of the user.
    describe 'authentication without a password' do
      # Anything that is not an actual password supplied by the requester.
      blank_secrets = ['', ' ', "\t", nil]

      it 'is NOT allowed for a user with no password who requires confirmation' do
        user = create(:unconfirmed_user)
        expect(user.password_digest).to be_nil
        expect(user.confirmation_required?).to be true

        blank_secrets.each do |secret|
          expect(user.authenticate(secret)).to be(false), "authenticate(#{secret.inspect}) must be false"
        end
        expect(user.authenticate('any_string')).to be(false)
      end

      it 'is NOT allowed for a user with no password who does not require confirmation' do
        user = create(:unconfirmed_user)
        user.find_or_create_confirmation(:email_confirmation).confirm!
        expect(user.reload.confirmation_required?).to be false

        blank_secrets.each do |secret|
          expect(user.authenticate(secret)).to be(false), "authenticate(#{secret.inspect}) must be false"
        end
        expect(user.authenticate('any_string')).to be(false)
      end

      it 'is NOT allowed for an unpersisted user with no password' do
        user = described_class.new(email: 'bob@citizenlab.co', locale: 'en')

        blank_secrets.each do |secret|
          expect(user.authenticate(secret)).to be(false), "authenticate(#{secret.inspect}) must be false"
        end
        expect(user.authenticate('any_string')).to be(false)
      end

      it 'is NOT allowed for an SSO user who never set a password' do
        user = create(:unconfirmed_user)
        user.identities << create(:facebook_identity, user: user)
        user.find_or_create_confirmation(:email_confirmation).confirm!

        blank_secrets.each do |secret|
          expect(user.authenticate(secret)).to be(false), "authenticate(#{secret.inspect}) must be false"
        end
      end

      it 'is NOT allowed for an invited user who has not accepted their invite' do
        user = create(:invited_user)
        expect(user.password_digest).to be_nil
        expect(user.invite_pending?).to be true

        blank_secrets.each do |secret|
          expect(user.authenticate(secret)).to be(false), "authenticate(#{secret.inspect}) must be false"
        end
        expect(user.authenticate('any_string')).to be(false)
      end

      it 'is NOT allowed for a super admin with no password' do
        user = create(:unconfirmed_user, email: 'hello@citizenlab.co', roles: [{ type: 'admin' }])
        expect(user.super_admin?).to be true

        blank_secrets.each do |secret|
          expect(user.authenticate(secret)).to be(false), "authenticate(#{secret.inspect}) must be false"
        end
      end

      it 'is NOT allowed for a user who does have a password' do
        user = create(:user, password: 'democracy2.0')

        blank_secrets.each do |secret|
          expect(user.authenticate(secret)).to be(false), "authenticate(#{secret.inspect}) must be false"
        end
      end
    end

    describe 'authentication with a password' do
      let(:user) { create(:user, password: 'democracy2.0') }

      it 'returns the user when the password matches' do
        expect(user.authenticate('democracy2.0')).to eq user
      end

      it 'returns false when the password does not match' do
        expect(user.authenticate('democracy2.1')).to be(false)
      end
    end
  end

  describe 'email' do
    it 'is invalid if there is a case insensitive duplicate' do
      create(:user, email: 'KoEn@citizenlab.co')
      user = build(:user, email: 'kOeN@citizenlab.co')
      expect(user).to be_invalid
    end

    it 'is invalid when new record and the domain is on our blacklist' do
      u1 = build(:user, email: 'xwrknecgyq_1542135485@039b1ee.netsolhost.com')
      expect(u1).to be_invalid

      # We mildly obfuscate the error message to make a spammers life a little more difficult,
      # especially avoiding leaking info about which domains are blacklisted.
      expect(u1.errors.details[:email]).to eq [{ error: 'something_went_wrong', code: 'zrb-42' }]
    end

    it 'is invalid when existing record and the domain is updated to a domain on our blacklist' do
      user = create(:user, email: 'allowed@domain.com')
      user.email = 'blocked@039b1ee.netsolhost.com'

      expect(user).to be_invalid
      expect(user.errors.details[:email]).to eq [{ error: 'something_went_wrong', code: 'zrb-42' }]
    end

    # We avoid invalidating users who had a now-blocked email domain before it was blocked
    it 'is valid if domain is on our blacklist but are updating other user attributes' do
      user = create(:user)
      user.update_column(:email, 'blocked@039b1ee.netsolhost.com') # bypasses validations

      user.first_name = 'UpdatedName'
      expect(user).to be_valid
    end

    it 'is valid if domain is on our blacklist but also on our whitelist' do
      common_spam_domains = Rails.root.join('config/common_spam_domains.txt').readlines.map { |x| x.strip.downcase }
      expect(common_spam_domains).to include('yopmail.com')
      expect(EmailDomainBlacklist::WHITELISTED_DOMAINS).to include('yopmail.com')

      user = build(:user, email: 'someone@yopmail.com')
      expect(user).to be_valid
    end

    it 'is invalid when new record and the email is banned' do
      EmailBan.ban!('banned.user+test@gmail.com')
      user = build(:user, email: 'banneduser@gmail.com') # normalized match

      expect(user).to be_invalid
      expect(user.errors.details[:email]).to eq [{ error: 'something_went_wrong', code: 'zrb-43' }]
    end

    it 'is invalid when existing record and the email is updated to a banned email' do
      EmailBan.ban!('banned@example.com')
      user = create(:user, email: 'allowed@domain.com')
      user.email = 'banned@example.com'

      expect(user).to be_invalid
      expect(user.errors.details[:email]).to eq [{ error: 'something_went_wrong', code: 'zrb-43' }]
    end

    it 'is valid if email is banned but are updating other user attributes' do
      user = create(:user)
      user.update_column(:email, 'now_banned@example.com') # bypasses validations
      EmailBan.ban!('now_banned@example.com')

      user.first_name = 'UpdatedName'
      expect(user).to be_valid
    end

    it 'is not required when a unique code is present' do
      u1 = build(:user, email: nil, unique_code: '1234abcd')
      expect(u1).to be_valid
    end
  end

  describe 'email bounce' do
    let(:user) { create(:user, email: 'bounced@example.com', email_bounced_at: 1.day.ago, email_bounce_reason: '550 No such user') }

    it 'is cleared when the email changes' do
      user.update_columns(new_email: 'fixed@example.com')
      user.update!(email: 'fixed@example.com')
      expect(user.reload).to have_attributes(email_bounced_at: nil, email_bounce_reason: nil)
    end

    it 'is kept when the email only changes case' do
      user.update!(email: 'Bounced@Example.com')
      expect(user.reload.email_bounced_at).to be_present
    end

    it 'is kept when other attributes change' do
      user.update!(first_name: 'Someone')
      expect(user.reload).to be_email_bounced
    end
  end

  describe 'new_email' do
    it 'is invalid when new record and the domain is on our blacklist' do
      user = build(:user, new_email: 'xwrknecgyq_1542135485@039b1ee.netsolhost.com')
      expect(user).to be_invalid

      # We mildly obfuscate the error message to make a spammers life a little more difficult,
      # especially avoiding leaking info about which domains are blacklisted.
      expect(user.errors.details[:new_email]).to eq [{ error: 'something_went_wrong', code: 'zrb-42' }]
    end

    it 'is invalid when existing record and the domain is updated to a domain on our blacklist' do
      user = create(:user, new_email: 'allowed@domain.com')
      user.new_email = 'blocked@039b1ee.netsolhost.com'

      expect(user).to be_invalid
      expect(user.errors.details[:new_email]).to eq [{ error: 'something_went_wrong', code: 'zrb-42' }]
    end

    # We avoid invalidating users who had a now-blocked email domain before it was blocked
    it 'is valid if domain is on our blacklist but are updating other user attributes' do
      user = create(:user)
      user.update_column(:new_email, 'blocked@039b1ee.netsolhost.com') # bypasses validations

      user.first_name = 'UpdatedName'
      expect(user).to be_valid
    end

    it 'is valid if domain is on our blacklist but also on our whitelist' do
      common_spam_domains = Rails.root.join('config/common_spam_domains.txt').readlines.map { |x| x.strip.downcase }
      expect(common_spam_domains).to include('yopmail.com')
      expect(EmailDomainBlacklist::WHITELISTED_DOMAINS).to include('yopmail.com')

      user = build(:user, new_email: 'someone@yopmail.com')
      expect(user).to be_valid
    end

    it 'is invalid when the new_email is banned' do
      EmailBan.ban!('banned.user+test@gmail.com')
      user = build(:user, new_email: 'banneduser@gmail.com') # normalized match

      expect(user).to be_invalid
      expect(user.errors.details[:new_email]).to eq [{ error: 'something_went_wrong', code: 'zrb-43' }]
    end

    it 'is valid if new_email is banned but are updating other user attributes' do
      user = create(:user)
      user.update_column(:new_email, 'now_banned@example.com') # bypasses validations
      EmailBan.ban!('now_banned@example.com')

      user.first_name = 'UpdatedName'
      expect(user).to be_valid
    end

    it 'is invalid email if the new email is not a valid email' do
      user = build(:user, new_email: 'test_test.com')
      expect(user).to be_invalid
      expect(user.errors.details[:new_email]).not_to be_present
      expect(user.errors.details[:email]).to eq [{ error: :invalid, value: 'test_test.com' }]
    end

    it 'is invalid email if there is a case insensitive duplicate of the new email' do
      create(:user, email: 'KoEn@citizenlab.co')
      user = build(:user, new_email: 'kOeN@citizenlab.co')
      expect(user).to be_invalid
      expect(user.errors.details[:new_email]).not_to be_present
      expect(user.errors.details[:email]).to eq [{ error: :taken, value: 'kOeN@citizenlab.co' }]
    end
  end

  describe 'unique_code' do
    it 'returns an error if it already exists' do
      create(:user, unique_code: '1234abcd')
      expect { create(:user, unique_code: '1234abcd') }.to raise_error(ActiveRecord::RecordNotUnique)
    end
  end

  describe 'password' do
    it 'is valid when not supplied at all' do
      # This is allowed to allow accounts without a password
      u = build(:unconfirmed_user)
      expect(u).to be_valid
    end

    it 'is valid when set to empty string' do
      u = build(:user, password: '')
      expect(u).to be_valid
    end

    it 'is valid when nil' do
      u = build(:user, password: nil)
      expect(u).to be_valid
    end

    it 'does not create a password digest if the password is empty' do
      u = build(:user, password: '')
      expect(u.password_digest).to be_nil
    end

    it 'does not create a password digest if the password is nil' do
      u = build(:user, password: nil)
      expect(u.password_digest).to be_nil
    end

    it 'is invalid if its a common password' do
      CommonPassword.initialize!
      u = build(:user, password: 'password123')
      expect(u).to be_invalid
    end

    it 'is valid when its a strong password' do
      u = build(:user, password: '9x6TUuzSfkzyQrQFhxN9')
      expect(u).to be_valid
    end

    it 'is valid when longer than minimum length' do
      settings = AppConfiguration.instance.settings
      settings['password_login'] = {
        'enabled' => true,
        'allowed' => true,
        'minimum_length' => 5
      }
      AppConfiguration.instance.update! settings: settings

      u = build(:user, password: 'zen3F28')
      expect(u).to be_valid
    end

    it 'is invalid when shorter than minimum length' do
      settings = AppConfiguration.instance.settings
      settings['password_login'] = {
        'enabled' => true,
        'allowed' => true,
        'minimum_length' => 5
      }
      AppConfiguration.instance.update! settings: settings

      u = build(:user, password: 'FetGaVW856')
      expect(u).to be_valid

      settings['password_login']['minimum_length'] = 12
      AppConfiguration.instance.update! settings: settings

      expect(u).to be_invalid
    end

    # NOTE: These tests match the frontend tests found in front/app/components/UI/PasswordInput/passwordMeetsStrength.test.ts
    it 'does not enforce password strength when minimum_strength is 0 (default)' do
      # A long but weak password passes when the strength check is disabled.
      u = build(:user, password: 'aaaaaaaaaaaaaaaa')
      expect(u).to be_valid
    end

    it 'is invalid when weaker than the configured minimum strength' do
      settings = AppConfiguration.instance.settings
      settings['password_login'] = settings['password_login'].merge('minimum_strength' => 3)
      AppConfiguration.instance.update! settings: settings

      u = build(:user, password: 'aaaaaaaaaaaaaaaa')
      expect(u).to be_invalid
      expect(u.errors.details[:password]).to include(a_hash_including(error: :too_weak))
    end

    it 'is valid when at least as strong as the configured minimum strength' do
      settings = AppConfiguration.instance.settings
      settings['password_login'] = settings['password_login'].merge('minimum_strength' => 3)
      AppConfiguration.instance.update! settings: settings

      u = build(:user, password: 'correct horse battery staple')
      expect(u).to be_valid
    end
  end

  describe 'bio sanitizer' do
    it 'sanitizes script tags in the body' do
      user = create(:user, bio_multiloc: {
        'en' => '<p>Test</p><script>This should be removed!</script>'
      })
      expect(user.bio_multiloc).to eq({ 'en' => '<p>Test</p>This should be removed!' })
    end

    it 'strips style attributes from the body' do
      user = create(:user, bio_multiloc: {
        'en' => '<p style="color:red"><strong>Hi</strong></p>'
      })
      expect(user.bio_multiloc).to eq({ 'en' => '<p><strong>Hi</strong></p>' })
    end

    it 'keeps decoration and link formatting' do
      user = create(:user, bio_multiloc: {
        'en' => '<p><strong>bold</strong> <em>italic</em> <a href="https://example.com">link</a></p>'
      })
      expect(user.bio_multiloc).to eq({
        'en' => '<p><strong>bold</strong> <em>italic</em> <a href="https://example.com" rel="nofollow">link</a></p>'
      })
    end

    it 'removes video iframes from the body' do
      user = create(:user, bio_multiloc: {
        'en' => '<p>Watch</p><iframe src="https://www.youtube.com/embed/abc"></iframe>'
      })
      expect(user.bio_multiloc).to eq({ 'en' => '<p>Watch</p>' })
    end
  end

  describe 'locale' do
    before do
      settings = AppConfiguration.instance.settings
      settings['core']['locales'] = %w[en nl-BE fr-FR]
      AppConfiguration.instance.update!(settings: settings)
    end

    it "is valid when it's one of the configured locales" do
      user = build(:user, locale: 'nl-BE')
      expect(user).to be_valid
    end

    it "is invalid when it's not one of the configured locales" do
      user = build(:user, locale: 'pt')
      expect { user.valid? }.to(change { user.errors[:locale] })
    end
  end

  describe 'avatar' do
    it "is blank generated when it's not specified" do
      user = build(:user, avatar: nil)
      user.save
      expect(user.avatar).to be_blank
    end
  end

  describe 'demographic fields' do
    let(:gender_field) { create(:custom_field_gender, :with_options) }

    def user_with_answer(field, value)
      build(:user, custom_field_answers: [build(:custom_field_answer, custom_field: field, value: value)])
    end

    it 'is valid with valid built-in answers' do
      expect(user_with_answer(gender_field, 'male')).to be_valid
      expect(user_with_answer(create(:custom_field_birthyear), Time.now.year - 13)).to be_valid
      expect(user_with_answer(create(:custom_field_domicile), 'outside')).to be_valid
    end

    it 'is invalid with an invalid built-in answer' do
      user = user_with_answer(gender_field, 'somethingelse')
      expect { user.valid? }.to(change { user.errors[:'custom_field_answers.value'] })
    end
  end

  describe 'roles' do
    it 'is valid without roles' do
      u = build(:user, roles: [])
      expect(u).to be_valid
    end

    it 'is valid when the user is an admin' do
      u = build(:user, roles: [{ type: 'admin' }])
      expect(u).to be_valid
    end

    it 'is invalid when the user has an unknown role type' do
      u = build(:user, roles: [{ type: 'stonecarver' }])
      expect { u.valid? }.to(change { u.errors[:roles] })
    end

    it 'is valid when the user is a project moderator' do
      project = create(:project)
      u = build(:user, roles: [{ type: 'project_moderator', project_id: project.id }])
      expect(u).to be_valid
    end

    it 'is invalid when a project_moderator is missing a project_id' do
      u = build(:user, roles: [{ type: 'project_moderator' }])
      expect { u.valid? }.to(change { u.errors[:roles] })
    end

    it 'is valid when the user is a project_folder moderator' do
      project_folder = create(:project_folder)
      u = build(:user, roles: [{ type: 'project_folder_moderator', project_folder_id: project_folder.id }])
      expect(u).to be_valid
    end

    it 'is invalid when a project_folder_moderator is missing a project_folder_id' do
      u = build(:user, roles: [{ type: 'project_folder_moderator' }])
      expect { u.valid? }.to(change { u.errors[:roles] })
    end
  end

  describe 'admin?' do
    it 'responds true when the user has the admin role' do
      u = build(:user, roles: [{ type: 'admin' }])
      expect(u.admin?).to be true
    end

    it 'responds false when the user does not have the admin role' do
      u = build(:user, roles: [])
      expect(u.admin?).to be false
    end
  end

  describe 'project_moderator?' do
    it 'responds false when the user does not have a project_moderator role' do
      l = create(:project)
      u = build(:user, roles: [])
      expect(u.project_moderator?(l.id)).to be false
    end

    it 'responds false when the user is not a project_moderator and no project_id is passed' do
      u = build(:admin)
      expect(u.project_moderator?).to be false
    end

    it 'responds true when the user has the project_moderator role' do
      l = create(:project)
      u = build(:user, roles: [{ type: 'project_moderator', project_id: l.id }])
      expect(u.project_moderator?(l.id)).to be true
    end

    it 'responds false when the user does not have a project_moderator role for the given project' do
      l1 = create(:project)
      l2 = create(:project)
      u = build(:user, roles: [{ type: 'project_moderator', project_id: l1.id }])
      expect(u.project_moderator?(l2.id)).to be false
    end

    it 'responds true when the user is project_moderator and no project_id is passed' do
      u = build(:user, roles: [{ type: 'project_moderator', project_id: 'project_id' }])
      expect(u.project_moderator?).to be true
    end
  end

  describe 'project_folder_moderator?' do
    it 'responds true when the user has the project_folder_moderator role' do
      l = create(:project_folder)
      u = build(:user, roles: [{ type: 'project_folder_moderator', project_folder_id: l.id }])
      expect(u.project_folder_moderator?(l.id)).to be true
    end

    it 'responds false when the user does not have a project_folder_moderator role' do
      l = create(:project_folder)
      u = build(:user, roles: [])
      expect(u.project_folder_moderator?(l.id)).to be false
    end

    it 'responds false when the user does not have a project_folder_moderator role for the given project_folder' do
      l1 = create(:project_folder)
      l2 = create(:project_folder)
      u = build(:user, roles: [{ type: 'project_folder_moderator', project_folder_id: l1.id }])
      expect(u.project_folder_moderator?(l2.id)).to be false
    end

    it 'responds true when the user is project_folder_moderator and no project_folder_id is passed' do
      u = build(:user, roles: [{ type: 'project_folder_moderator', project_folder_id: 'project_folder_id' }])
      expect(u.project_folder_moderator?).to be true
    end

    it 'responds false when the user is not a project_folder_moderator and no project_folder_id is passed' do
      u = build(:admin)
      expect(u.project_folder_moderator?).to be false
    end
  end

  describe 'moderator?' do
    it 'responds true when the user has the project_folder_moderator role' do
      folder = create(:project_folder)
      u = build(:user, roles: [{ type: 'project_folder_moderator', project_folder_id: folder.id }])
      expect(u.moderator?).to be true
    end

    it 'responds true when the user is project_moderator' do
      u = build(:user, roles: [{ type: 'project_moderator', project_id: 'project_id' }])
      expect(u.moderator?).to be true
    end

    it 'responds true when the user is space_moderator' do
      u = build(:user, roles: [{ type: 'space_moderator', space_id: 'space_id' }])
      expect(u.moderator?).to be true
    end

    it 'responds false when the user does not have any moderator roles' do
      u = build(:user, roles: [])
      expect(u.moderator?).to be false
    end
  end

  describe 'add_role' do
    it 'gives a user moderator rights for a project' do
      usr = create(:user, roles: [])
      prj = create(:project)
      expect(usr.project_moderator?(prj.id)).to be false

      usr.add_role 'project_moderator', project_id: prj.id
      expect(usr.save).to be true
      expect(usr.project_moderator?(prj.id)).to be true
      expect(usr.project_moderator?(create(:project).id)).to be false
    end
  end

  describe 'delete_role' do
    it 'denies a user from his admin rights' do
      admin = create(:admin)
      admin.delete_role('admin')

      aggregate_failures 'testing admin' do
        expect(admin).to be_valid
        expect(admin).not_to be_admin
      end
    end

    it 'denies a user from his moderator rights' do
      project = create(:project)
      moderator = create(:project_moderator, projects: [project])

      moderator.delete_role 'project_moderator', project_id: project.id
      expect(moderator.save).to be true
      expect(moderator.project_moderator?(project.id)).to be false
    end
  end

  describe 'super_admin?' do
    it 'returns true for admins with various Go Vocal and Citizenlab email variations' do
      users = [
        build_stubbed(:admin, email: 'hello@citizenlab.co'),
        build_stubbed(:admin, email: 'hello+admin@citizenLab.co'),
        build_stubbed(:admin, email: 'hello@citizenlab.eu'),
        build_stubbed(:admin, email: 'moderator+admin@citizenlab.be'),
        build_stubbed(:admin, email: 'cheese.lover@CitizenLab.ch'),
        build_stubbed(:admin, email: 'Fritz+Wurst@Citizenlab.de'),
        build_stubbed(:admin, email: 'breek.nou.mijn.klomp@citizenlab.NL'),
        build_stubbed(:admin, email: 'bigger@citizenlab.us'),
        build_stubbed(:admin, email: 'magdalena@citizenlab.cl'),
        build_stubbed(:admin, email: 'hello+admin@CITIZENLAB.UK'),
        build_stubbed(:admin, email: 'hello@govocal.com'),
        build_stubbed(:admin, email: 'hello+admin@govocal.com'),
        build_stubbed(:admin, email: 'hello@govocal.eu'),
        build_stubbed(:admin, email: 'moderator+admin@govocal.be'),
        build_stubbed(:admin, email: 'cheese.lover@Govocal.ch'),
        build_stubbed(:admin, email: 'Fritz+Wurst@Govocal.de'),
        build_stubbed(:admin, email: 'breek.nou.mijn.klomp@govocal.NL'),
        build_stubbed(:admin, email: 'bigger@govocal.us'),
        build_stubbed(:admin, email: 'magdalena@govocal.cl'),
        build_stubbed(:admin, email: 'hello+admin@GOVOCAL.UK'),
        build_stubbed(:admin, email: 'hello@demo.govocal.com'),
        build_stubbed(:admin, email: 'hello@Demo.CitizenLab.EU')
      ]

      expect(users).to all be_super_admin
    end

    it 'returns false for non-Go Vocal emails' do
      strangers = [
        build_stubbed(:admin, email: 'hello@citizenlab.com'),
        build_stubbed(:admin, email: 'citizenlab.co@gmail.com'),
        build_stubbed(:admin, email: 'govocal.com@gmail.com'),
        build_stubbed(:admin, email: 'hello@evilgovocal.com'),
        build_stubbed(:admin, email: 'hello@evil-govocal.com'),
        build_stubbed(:admin, email: 'hello@demo.evilgovocal.com'),
        build_stubbed(:admin, email: 'hello@govocal.com.evil.io'),
        build_stubbed(:admin, email: 'hello@notcitizenlab.co'),
        build_stubbed(:admin)
      ]
      expect(strangers).not_to include(be_super_admin)
    end

    it 'returns false for non-admins' do
      user = build_stubbed(:user, email: 'hello@govocal.com')
      expect(user).not_to be_super_admin
    end
  end

  describe 'highest_role' do
    it 'correctly returns the highest role the user posesses' do
      expect(build_stubbed(:admin, email: 'hello@govocal.com').highest_role).to eq :super_admin
      expect(build_stubbed(:admin).highest_role).to eq :admin
      expect(build_stubbed(:user).highest_role).to eq :user
    end

    it 'correctly returns the highest role a moderator posesses' do
      expect(build_stubbed(:project_moderator).highest_role).to eq :project_moderator
    end

    it 'ignores a moderator role that is missing its scope id' do
      # Mirrors moderated_*_ids (which compact out nil ids): a type-only role
      # hash does not make the user a moderator.
      user = build_stubbed(:user, roles: [{ 'type' => 'project_moderator' }])
      expect(user.highest_role).to eq :user
      expect(user.project_moderator?).to be false
    end
  end

  describe 'token_expiry_key rotation on highest_role change' do
    # Rotating token_expiry_key invalidates any outstanding JWT, so its
    # highest_role claim can't go stale after a role change (TAN-6826).

    # Set a known key, then reload so highest_role_after_initialize reflects the
    # persisted roles. update_column bypasses the callback we're testing.
    def with_known_key(user)
      user.update_column(:token_expiry_key, 'initial-key')
      User.find(user.id)
    end

    context 'when the change alters highest_role' do
      it 'rotates when a regular user becomes an admin' do
        user = with_known_key(create(:user, roles: []))
        user.update!(roles: [{ 'type' => 'admin' }])
        expect(user.token_expiry_key).not_to eq('initial-key')
      end

      it 'rotates when a project moderator is promoted to admin' do
        user = with_known_key(create(:project_moderator, projects: [create(:project)]))
        user.update!(roles: user.roles + [{ 'type' => 'admin' }])
        expect(user.token_expiry_key).not_to eq('initial-key')
      end

      it 'rotates when an admin is demoted to project moderator' do
        user = with_known_key(create(:admin))
        user.update!(roles: [{ 'type' => 'project_moderator', 'project_id' => create(:project).id }])
        expect(user.token_expiry_key).not_to eq('initial-key')
      end

      it 'rotates when a moderator gains a higher-ranked role' do
        # project_moderator + a folder-moderator role => highest_role rises to folder
        user = with_known_key(create(:project_moderator, projects: [create(:project)]))
        user.update!(roles: user.roles + [{ 'type' => 'project_folder_moderator', 'project_folder_id' => create(:project_folder).id }])
        expect(user.token_expiry_key).not_to eq('initial-key')
      end

      it 'rotates when all roles are removed' do
        user = with_known_key(create(:admin))
        user.update!(roles: [])
        expect(user.token_expiry_key).not_to eq('initial-key')
      end
    end

    context 'when the change leaves highest_role unchanged' do
      it 'does not rotate when an admin also gains a moderator role' do
        # admin + a lower-ranked moderator role => highest_role stays admin
        user = with_known_key(create(:admin))
        user.update!(roles: user.roles + [{ 'type' => 'project_moderator', 'project_id' => create(:project).id }])
        expect(user.token_expiry_key).to eq('initial-key')
      end

      it 'does not rotate when a moderator gains a lower-ranked role' do
        # space_moderator + a lower-ranked project-moderator role => highest_role stays space
        user = with_known_key(create(:space_moderator, spaces: [create(:space)]))
        user.update!(roles: user.roles + [{ 'type' => 'project_moderator', 'project_id' => create(:project).id }])
        expect(user.token_expiry_key).to eq('initial-key')
      end

      it 'does not rotate when a project moderator gains an extra project role' do
        user = with_known_key(create(:project_moderator, projects: [create(:project)]))
        user.update!(roles: user.roles + [{ 'type' => 'project_moderator', 'project_id' => create(:project).id }])
        expect(user.token_expiry_key).to eq('initial-key')
      end

      it 'does not rotate when a folder moderator gains an extra folder role' do
        user = with_known_key(create(:project_folder_moderator, project_folders: [create(:project_folder)]))
        user.update!(roles: user.roles + [{ 'type' => 'project_folder_moderator', 'project_folder_id' => create(:project_folder).id }])
        expect(user.token_expiry_key).to eq('initial-key')
      end

      it 'does not rotate when a space moderator gains an extra space role' do
        user = with_known_key(create(:space_moderator, spaces: [create(:space)]))
        user.update!(roles: user.roles + [{ 'type' => 'space_moderator', 'space_id' => create(:space).id }])
        expect(user.token_expiry_key).to eq('initial-key')
      end

      it 'does not rotate on a non-role update' do
        user = with_known_key(create(:admin))
        user.update!(first_name: 'Updated')
        expect(user.token_expiry_key).to eq('initial-key')
      end
    end

    it 'does not rotate on create (no prior token to invalidate)' do
      expect(create(:admin).token_expiry_key).to be_nil
    end
  end

  describe 'onboarding' do
    it 'is valid when empty' do
      u = build(:user, onboarding: {})
      expect(u).to be_valid
    end

    it 'is valid when topics are satisfied' do
      u = build(:user, onboarding: { topics_and_areas: 'satisfied' })
      expect(u).to be_valid
    end

    it 'is invalid when the key is not valid' do
      u = build(:user, onboarding: { bananas: 'satisfied' })
      expect(u).to be_invalid
    end

    it 'is invalid when the value is not valid' do
      u = build(:user, onboarding: { topics_and_areas: 'bananas' })
      expect(u).to be_invalid
    end
  end

  describe 'early_access_opt_ins' do
    before do
      allow(AppConfiguration::Settings).to receive(:early_access_tiers)
        .and_return({ 'general_feature' => 'general', 'internal_feature' => 'internal' })
    end

    it 'is empty by default' do
      expect(create(:admin).early_access_opt_ins).to eq []
    end

    it 'accepts a feature offered to the user' do
      expect(build(:admin, early_access_opt_ins: ['general_feature'])).to be_valid
    end

    it 'is invalid when the feature is not in early access' do
      expect(build(:admin, early_access_opt_ins: ['analysis'])).to be_invalid
    end

    it 'is invalid when the feature is only offered to Go Vocal staff' do
      expect(build(:admin, early_access_opt_ins: ['internal_feature'])).to be_invalid
    end

    it 'accepts an internal feature for a Go Vocal admin' do
      expect(build(:super_admin, early_access_opt_ins: ['internal_feature'])).to be_valid
    end

    it 'is invalid when the same feature is listed twice' do
      expect(build(:admin, early_access_opt_ins: %w[general_feature general_feature])).to be_invalid
    end

    it 'accepts a change that carries a feature which left early access' do
      admin = create(:admin, early_access_opt_ins: ['general_feature'])
      allow(AppConfiguration::Settings).to receive(:early_access_tiers)
        .and_return({ 'other_feature' => 'general' })

      admin.early_access_opt_ins = %w[general_feature other_feature]

      expect(admin).to be_valid
    end

    describe '#early_access_tiers' do
      it 'offers the general tier to an admin' do
        expect(build(:admin).early_access_tiers).to eq %w[general]
      end

      it 'offers both tiers to a Go Vocal admin' do
        expect(build(:super_admin).early_access_tiers).to match_array(%w[general internal])
      end

      it 'offers nothing to a resident' do
        expect(build(:user).early_access_tiers).to be_empty
      end
    end

    describe '#offered_early_access_features' do
      it 'does not offer a feature the platform already has on' do
        allow(AppConfiguration::Settings).to receive(:early_access_tiers)
          .and_return({ 'analysis' => 'general', 'general_feature' => 'general' })
        SettingsService.new.activate_feature!('analysis')

        expect(build(:admin).offered_early_access_features).to eq({ 'general_feature' => 'general' })
      end

      context 'when the platform upgrades the internal feature' do
        before do
          AppConfiguration.instance.settings['internal_feature'] = {
            'allowed' => false, 'enabled' => false, 'early_access_upgrade' => true
          }
        end

        it 'offers the feature to an admin as general' do
          expect(build(:admin).offered_early_access_features)
            .to eq({ 'general_feature' => 'general', 'internal_feature' => 'general' })
        end

        it 'accepts an opt-in from an admin' do
          expect(build(:admin, early_access_opt_ins: ['internal_feature'])).to be_valid
        end

        it 'still offers nothing to a resident' do
          expect(build(:user).offered_early_access_features).to be_empty
        end
      end

      it 'ignores an upgrade on a general feature' do
        AppConfiguration.instance.settings['general_feature'] = {
          'allowed' => false, 'enabled' => false, 'early_access_upgrade' => true
        }

        expect(build(:admin).offered_early_access_features).to eq({ 'general_feature' => 'general' })
      end
    end

    describe '#early_access_overrides' do
      it 'returns what an admin opted into' do
        admin = build(:admin, early_access_opt_ins: ['general_feature'])
        expect(admin.early_access_overrides).to eq Set.new(['general_feature'])
      end

      it 'returns nothing for a resident' do
        resident = build(:user)
        resident.early_access_opt_ins = ['general_feature']

        expect(resident.early_access_overrides).to be_empty
      end

      it 'drops an internal feature an admin is no longer eligible for' do
        admin = build(:super_admin, early_access_opt_ins: ['internal_feature'])
        admin.email = 'someone@example.com'

        expect(admin.early_access_overrides).to be_empty
      end

      it 'drops an internal feature when the platform removes its upgrade' do
        admin = build(:admin, early_access_opt_ins: ['internal_feature'])
        AppConfiguration.instance.settings['internal_feature'] = { 'early_access_upgrade' => false }

        expect(admin.early_access_overrides).to be_empty
      end

      it 'drops a stored feature that left early access' do
        admin = build(:admin, early_access_opt_ins: ['general_feature'])
        allow(AppConfiguration::Settings).to receive(:early_access_tiers).and_return({})

        expect(admin.early_access_overrides).to be_empty
      end
    end
  end

  describe 'early_access_prompts' do
    let(:admin) { create(:admin) }

    before do
      allow(AppConfiguration::Settings).to receive(:early_access_tiers)
        .and_return({ 'general_feature' => 'general', 'internal_feature' => 'internal' })
    end

    it 'is empty by default' do
      expect(admin.early_access_prompts).to eq({})
    end

    it 'invites the user to try an offered feature' do
      expect(admin.early_access_prompts_due).to eq ['general_feature']
    end

    it 'does not invite a user who turned the feature on' do
      admin.update!(early_access_opt_ins: ['general_feature'])

      expect(admin.early_access_prompts_due).to be_empty
    end

    describe 'after "Not now"' do
      using RSpec::Parameterized::TableSyntax

      where(:declines, :days_ago, :due) do
        1 | 6  | false
        1 | 7  | true
        2 | 13 | false
        2 | 14 | true
        3 | 29 | false
        3 | 30 | true
        4 | 365 | false
      end

      with_them do
        it 'waits 7, then 14, then 30 days, then stops inviting' do
          admin.update!(early_access_prompts: {
            'general_feature' => { 'declines' => declines, 'last_declined_at' => days_ago.days.ago.iso8601 }
          })

          expect(admin.early_access_prompts_due.include?('general_feature')).to eq due
        end
      end
    end

    describe '#decline_early_access' do
      it 'counts the "Not now" and when it happened' do
        freeze_time do
          expect(admin.decline_early_access('general_feature')).to be true
          expect(admin.reload.early_access_prompts['general_feature'])
            .to eq('declines' => 1, 'last_declined_at' => Time.zone.now.iso8601)
        end
      end

      it 'refuses a feature the user is not offered' do
        expect(admin.decline_early_access('internal_feature')).to be false
        expect(admin.errors.details[:early_access_prompts]).to include(error: 'not_offered', value: 'internal_feature')
      end
    end

    describe 'when the user turns a feature on or off' do
      it 'records when it was turned on' do
        freeze_time do
          admin.update!(early_access_opt_ins: ['general_feature'])

          expect(admin.early_access_prompts['general_feature']).to eq('enabled_at' => Time.zone.now.iso8601)
        end
      end

      it 'records when it was turned off and counts it as a "Not now"' do
        admin.update!(early_access_opt_ins: ['general_feature'])

        freeze_time do
          admin.update!(early_access_opt_ins: [])

          expect(admin.early_access_prompts['general_feature']).to include(
            'turned_off_at' => Time.zone.now.iso8601,
            'declines' => 1,
            'last_declined_at' => Time.zone.now.iso8601
          )
          expect(admin.early_access_prompts_due).to be_empty
        end
      end
    end
  end

  describe 'registered?' do
    it 'returns false when the user has not completed registration' do
      u = build(:user, registration_completed_at: nil)
      expect(u.registered?).to be false
    end

    it 'returns true when the user has completed registration' do
      u = build(:user)
      expect(u.registered?).to be true
    end
  end

  describe 'active?' do
    it 'returns true when the user has completed signup' do
      u = create(:unconfirmed_user)
      u.find_or_create_confirmation(:email_confirmation).confirm!
      expect(u.active?).to be true
    end

    it 'returns false when the user requires confirmation' do
      u = create(:unconfirmed_user)
      expect(u.active?).to be false
    end

    it 'returns false when the user is blocked' do
      u = create(:unconfirmed_user, block_end_at: 5.days.from_now)
      u.find_or_create_confirmation(:email_confirmation).confirm!
      expect(u.active?).to be false
    end

    it 'returns true when the user has confirmed their phone number' do
      u = create(:unconfirmed_phone_user)
      u.find_or_create_confirmation(:phone_confirmation).confirm!
      expect(u.active?).to be true
    end

    it 'returns false when the user has a phone number they have not confirmed' do
      u = create(:unconfirmed_phone_user)
      expect(u.active?).to be false
    end

    it 'returns false when the user confirmed their phone number but is blocked' do
      u = create(:unconfirmed_phone_user, block_end_at: 5.days.from_now)
      u.find_or_create_confirmation(:phone_confirmation).confirm!
      expect(u.active?).to be false
    end
  end

  describe 'registration_completed_at' do
    it 'is not set when a user is created' do
      u = create(:unconfirmed_user)
      expect(u.registration_completed_at).to be_nil
    end

    it 'is set when a user is confirmed' do
      u = create(:unconfirmed_user)
      u.find_or_create_confirmation(:email_confirmation).confirm!
      expect(u.registration_completed_at).not_to be_nil
    end

    it 'is not set when a phone user is created' do
      u = create(:unconfirmed_phone_user)
      expect(u.registration_completed_at).to be_nil
    end

    it 'is set when a user confirms their phone number' do
      u = create(:unconfirmed_phone_user)
      u.find_or_create_confirmation(:phone_confirmation).confirm!
      expect(u.registration_completed_at).not_to be_nil
    end

    it 'is set when an invited user accepts the invite' do
      u = create(:invited_user)
      u.update!(invite_status: 'accepted')
      expect(u.registration_completed_at).not_to be_nil
    end

    it 'is not set when an invited user accepts the invite with another email' do
      u = create(:invited_user)
      u.update!(invite_status: 'accepted', email: 'someone.else@example.com')
      expect(u.registration_completed_at).to be_nil
      expect(u.email_confirmed_at).to be_nil
    end

    it 'is set when an invited user accepts the invite with a different-case email' do
      u = create(:invited_user)
      u.update!(invite_status: 'accepted', email: u.email.upcase)
      expect(u.registration_completed_at).not_to be_nil
    end

    it 'is set when an SSO user is created' do
      u = create(:sso_user)
      expect(u.registration_completed_at).not_to be_nil
    end
  end

  describe 'groups and group_ids' do
    let!(:manual_group) { create(:group) }
    let!(:group) { create(:group) }

    let(:user) { create(:user, manual_groups: [manual_group, group]) }

    it 'returns manual groups' do
      expect(user.groups).to contain_exactly(manual_group, group)
      expect(user.group_ids).to contain_exactly(manual_group.id, group.id)
    end
  end

  describe 'in_group' do
    it 'gets all users in a manual group' do
      group = create(:group)
      users = create_list(:user, 3, manual_groups: [group])
      create_list(:user, 2)
      expect(described_class.in_group(group).pluck(:id)).to match_array users.map(&:id)
    end
  end

  describe 'in_any_group' do
    it 'gets the union of all users in the given groups' do
      group1 = create(:group)
      group2 = create(:group)
      user1 = create(:user, email: 'jos@test.com', manual_groups: [group2])
      user2 = create(:user, email: 'jules@test.com', manual_groups: [group1])
      user4 = create(:user, manual_groups: [group2])

      expect(described_class.in_any_group([group1, group2])).to contain_exactly(user1, user2, user4)
    end
  end

  describe 'in_any_groups?' do
    it 'returns true if the user is a member of one of the given groups' do
      group1, group2 = create_list(:group, 2)
      user = create(:user, manual_groups: [group1])
      expect(user.in_any_groups?(Group.none)).to be false
      expect(user.in_any_groups?(Group.where(id: group1))).to be true
      expect(user.in_any_groups?(Group.where(id: [group1, group2]))).to be true
      expect(user).not_to be_in_any_groups(Group.where(id: group2))
    end

    it 'returns false if the user is not in any groups' do
      group = create(:group)
      user = create(:user)
      expect(user.in_any_groups?([group])).to be false
    end
  end

  describe '.find_by_cimail' do
    it 'finds a user with the same email but different caps' do
      some_user = create(:user, email: 'SeBi@citizenlab.co')
      same_user = described_class.find_by_cimail 'sEbI@citizenlab.co'

      expect(some_user.id).to eq same_user&.id
    end

    it 'returns nil if no user record with that email was found' do
      expect(described_class.find_by_cimail('doesnotexist@example.com')).to be_nil
    end
  end

  describe '.find_by_phone_number' do
    it 'finds a user with the same number in a different format' do
      some_user = create(:user, :with_confirmed_phone, phone: '+14155552671')

      expect(described_class.find_by_phone_number('+1 (415) 555-2671')&.id).to eq some_user.id
    end

    it 'returns nil if no user record with that phone number was found' do
      expect(described_class.find_by_phone_number('+14155552671')).to be_nil
    end

    it 'does not match users without a phone number when the number is unparseable' do
      create(:user)

      expect(described_class.find_by_phone_number('not-a-number')).to be_nil
    end
  end

  context 'user confirmation' do
    subject(:user) { build(:unconfirmed_user) }

    after do
      user.clear_changes_information
    end

    it 'is created without any confirmation record' do
      user.save!
      expect(user.confirmations).to be_empty
    end

    it 'creates the confirmation on demand, without a code' do
      user.save!
      expect(user.find_or_create_confirmation(:email_confirmation).code).to be_nil
      expect(user.confirmations.pluck(:type)).to eq ['EmailConfirmation']
    end

    describe '#find_or_create_confirmation' do
      it 'reuses the confirmation instead of creating a second one' do
        user.save!
        confirmation = user.find_or_create_confirmation(:email_confirmation)

        expect { user.find_or_create_confirmation(:email_confirmation) }.not_to change(EmailConfirmation, :count)
        expect(user.find_or_create_confirmation(:email_confirmation)).to eq confirmation
      end

      # Two concurrent requests can both find no confirmation and both try to insert.
      it 'returns the row inserted by a concurrent request instead of raising' do
        user.save!
        expect(user.email_confirmation).to be_nil # caches the miss, as the loser of the race would
        concurrent = EmailConfirmation.create!(user: described_class.find(user.id))

        expect(user.find_or_create_confirmation(:email_confirmation)).to eq concurrent
      end

      it 'leaves the surrounding transaction usable after losing the race' do
        user.save!
        expect(user.email_confirmation).to be_nil
        EmailConfirmation.create!(user: described_class.find(user.id))

        ActiveRecord::Base.transaction do
          user.find_or_create_confirmation(:email_confirmation)
          user.update!(first_name: 'Raced')
        end

        expect(user.reload.first_name).to eq 'Raced'
      end
    end

    describe '#confirmation_pending?' do
      it 'answers for the phone before any confirmation record exists' do
        user.save!
        expect(user.confirmations).to be_empty

        expect(user.confirmation_pending?(:phone_confirmation)).to be false

        user.update!(phone: '+14155552671')
        expect(user.confirmation_pending?(:phone_confirmation)).to be true

        user.update!(phone_confirmed_at: Time.zone.now)
        expect(user.confirmation_pending?(:phone_confirmation)).to be false
      end

      it 'is true for the email as long as the user has not confirmed' do
        user.save!
        expect(user.confirmation_pending?(:email_confirmation)).to be true

        user.find_or_create_confirmation(:email_confirmation).confirm!
        expect(user.confirmation_pending?(:email_confirmation)).to be false
      end

      it 'is true for a change confirmation only while a new value is pending' do
        user.save!
        expect(user.confirmation_pending?(:new_email_confirmation)).to be false
        expect(user.confirmation_pending?(:new_phone_confirmation)).to be false

        user.update!(new_email: 'new@email.com', new_phone: '+14155552671')
        expect(user.confirmation_pending?(:new_email_confirmation)).to be true
        expect(user.confirmation_pending?(:new_phone_confirmation)).to be true
      end
    end

    describe '#confirmation_required?' do
      it 'returns false if the user already confirmed their account' do
        user.save!
        user.find_or_create_confirmation(:email_confirmation).confirm!
        expect(user.reload.confirmation_required?).to be false
      end

      it 'returns true if the user has not yet confirmed their account' do
        expect(user.confirmation_required?).to be true
      end

      it 'returns true when the user is an unverified SSO user with no email' do
        u = build(:unconfirmed_user, identities: [build(:facebook_identity)], email: nil)
        expect(u.confirmation_required?).to be true
      end
    end

    describe '#set_confirmation_required' do
      it 'does not perform a commit to the db' do
        user.validate
        expect(user.saved_change_to_confirmation_required?).to be false
        expect(user.saved_change_to_email_confirmed_at?).to be false
      end
    end

    describe '#email' do
      let(:email) { 'new_email@email.com' }

      it 'raises a taken error if email already exists' do
        create(:user, email: 'new_email@email.com')
        expect { user.update!(email: email) }.to raise_error(ActiveRecord::RecordInvalid)
      end

      it 'raises an invalid error if email is invalid' do
        invalid_email = 'newemail_com'
        expect { user.update!(email: invalid_email) }.to raise_error(ActiveRecord::RecordInvalid)
      end

      context 'when form submitted' do
        let(:save_options) { { context: :form_submission } }

        it 'cannot change the email if the user is passwordless' do
          user.update!(password: nil)
          user.assign_attributes(email: email)
          expect { user.save!(**save_options) }.to raise_error(ActiveRecord::RecordInvalid)
        end
      end
    end

    describe '#email_confirmation#confirm!' do
      it 'sets email confirmed at' do
        user.save!
        expect { user.find_or_create_confirmation(:email_confirmation).confirm! }.to change(user, :saved_change_to_email_confirmed_at?)
      end

      it 'cancels any pending email change initiated with the same email' do
        target_email = 'shared-email@provider.org'
        user2 = create(:user, new_email: target_email)
        user1 = create(:user, email: target_email)
        user2.find_or_create_confirmation(:new_email_confirmation).update!(code: '9999')

        user1.find_or_create_confirmation(:email_confirmation).update!(code: '1234')
        user1.update!(confirmation_required: true)
        user1.find_or_create_confirmation(:email_confirmation).confirm!

        user2.reload
        expect(user2.new_email).to be_nil
        expect(user2.new_email_confirmation).to be_nil
      end
    end
  end

  describe '#no_name?' do
    it 'returns true if first_name and last_name are null' do
      user = described_class.new(email: 'test@citizenlab.co', first_name: nil, last_name: nil)
      expect(user.no_name?).to be true
    end

    it 'returns true if first_name and last_name are blank strings' do
      user = described_class.new(email: 'test@citizenlab.co', first_name: '', last_name: '')
      expect(user.no_name?).to be true
    end

    it 'returns false if first_name is set' do
      user = described_class.new(email: 'test@citizenlab.co', first_name: 'Bob')
      expect(user.no_name?).to be false
    end

    it 'returns false if last_name is set' do
      user = described_class.new(email: 'test@citizenlab.co', last_name: 'Smith')
      expect(user.no_name?).to be false
    end

    it 'returns false if invite is pending' do
      user = described_class.new(email: 'test@citizenlab.co', invite_status: 'pending')
      expect(user.no_name?).to be false
    end
  end

  describe '#full_name' do
    it 'returns a consistent anonymous name if first_name and last_name are not set' do
      settings = AppConfiguration.instance.settings
      settings['core']['anonymous_name_scheme'] = 'animal'
      AppConfiguration.instance.update!(settings: settings)
      user = described_class.new(email: 'test@citizenlab.co')
      expect(user.full_name).to eq 'Aardvark Cat'
      expect(user.no_name?).to be true
    end
  end

  describe '#first_name' do
    it 'does not allow HTML in the name' do
      user = described_class.new
      user.first_name = '<script>alert("hacked")</script>Bob'
      user.validate
      expect(user.first_name).to eq 'alert("hacked")Bob'
    end

    it 'does not change valid names' do
      user = described_class.new
      user.first_name = 'Terry'
      user.validate
      expect(user.first_name).to eq 'Terry'
    end

    it 'does not entity-encode punctuation in a valid name' do
      user = described_class.new
      user.first_name = "Ann-Sofie O'Brien"
      user.validate
      expect(user.first_name).to eq "Ann-Sofie O'Brien"
    end

    it 'neutralises a payload hidden behind entity encoding' do
      user = described_class.new
      user.first_name = '&lt;img src=x onerror=alert(1)&gt;Bob'
      user.validate
      expect(user.first_name).to eq 'Bob'
    end

    it 'is invalid when it contains @' do
      user = build(:user, first_name: 'foo@example.com')
      expect(user).not_to be_valid
      expect(user.errors[:first_name]).to include('is invalid')
    end

    it 'is invalid when @ appears anywhere in the value' do
      user = build(:user, first_name: 'Bob@home')
      expect(user).not_to be_valid
      expect(user.errors[:first_name]).to include('is invalid')
    end

    it 'is valid when nil' do
      user = build(:user, first_name: nil)
      expect(user).to be_valid
    end

    it 'is valid when blank' do
      user = build(:user, first_name: '')
      expect(user).to be_valid
    end
  end

  describe 'slug generated from the name' do
    it 'keeps markup in the name out of the slug' do
      user = create(:user, slug: nil, first_name: '<b>Bob</b>', last_name: 'Smith')

      expect(user.slug).to eq 'bob-smith'
    end

    it 'keeps a payload in the name out of the slug' do
      user = create(:user, slug: nil, first_name: '<img src=x onerror=alert(1)>Bob', last_name: 'Smith')

      expect(user.slug).to eq 'bob-smith'
    end

    it 'is still valid when the name is nothing but markup' do
      user = create(:user, slug: nil, first_name: '<b></b>', last_name: '<i></i>')

      expect(user.slug).to match(Sluggable::SLUG_REGEX)
    end
  end

  describe '#last_name' do
    it 'does not allow HTML in the name' do
      user = described_class.new
      user.last_name = '<script>alert("hacked")</script><p>Bob</p>'
      user.validate
      expect(user.last_name).to eq 'alert("hacked")Bob'
    end

    it 'does not change valid names' do
      user = described_class.new
      user.first_name = 'Smith'
      user.validate
      expect(user.first_name).to eq 'Smith'
    end

    it 'is invalid when it contains @' do
      user = build(:user, last_name: 'foo@example.com')
      expect(user).not_to be_valid
      expect(user.errors[:last_name]).to include('is invalid')
    end

    it 'is invalid when @ appears anywhere in the value' do
      user = build(:user, last_name: 'Smith@home')
      expect(user).not_to be_valid
      expect(user.errors[:last_name]).to include('is invalid')
    end

    it 'is valid when nil' do
      user = build(:user, last_name: nil)
      expect(user).to be_valid
    end

    it 'is valid when blank' do
      user = build(:user, last_name: '')
      expect(user).to be_valid
    end
  end
end
