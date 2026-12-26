# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Mailgun Events' do
  explanation 'Endpoint that receives webhook events from Mailgun'
  header 'Content-Type', 'application/json'

  let(:api_key) { 'key-test' }

  before { stub_const('ENV', ENV.to_h.merge('MAILGUN_API_KEY' => api_key)) }

  post 'hooks/mailgun_events' do
    let(:delivery) { create(:delivery) }
    let(:timestamp) { '1532087464' }
    let(:token) { '19810be4e053736bc87ea4e047a722a1d50731d4df429b1baf' }
    let(:signature) { OpenSSL::HMAC.hexdigest('SHA256', api_key, timestamp + token) }
    let(:delivery_id) { delivery.id }

    let(:cl_tenant_id) { AppConfiguration.instance.id }
    let(:mailgun_event) do
      {
        signature: {
          'timestamp' => timestamp,
          'token' => token,
          'signature' => signature
        },
        'event-data': {
          event: 'opened',
          'user-variables': {
            cl_delivery_id: delivery_id,
            cl_tenant_id: cl_tenant_id
          }
        }
      }
    end

    example 'Receive a mailgun event webhook' do
      do_request(mailgun_event)
      expect(response_status).to eq 200
      expect(delivery.reload.delivery_status).to eq 'opened'
    end

    context 'when the webhook signing key differs from the API key' do
      let(:signing_key) { 'signing-key-test' }

      before { stub_const('ENV', ENV.to_h.merge('MAILGUN_WEBHOOK_SIGNING_KEY' => signing_key)) }

      example '[error] Reject an event signed with the API key', document: false do
        do_request(mailgun_event)
        expect(response_status).to eq 406
        expect(delivery.reload.delivery_status).not_to eq 'opened'
      end

      context 'and the event is signed with the signing key' do
        let(:signature) { OpenSSL::HMAC.hexdigest('SHA256', signing_key, timestamp + token) }

        example 'Receive an event signed with the webhook signing key', document: false do
          do_request(mailgun_event)
          expect(response_status).to eq 200
          expect(delivery.reload.delivery_status).to eq 'opened'
        end
      end
    end

    example 'Switches tenant correctly' do
      mailgun_event # create all data needed for this test
      tenant = Tenant.current
      # Reset current tenant schema to public.
      # The correct tenant will be set in around_action hook as in real requests.
      Apartment::Tenant.reset

      do_request(mailgun_event)
      expect(response_status).to eq 200
      expect(Sentry.get_current_scope.tags).to include(switched_tenant: 'example.org')

      tenant.switch!
      expect(delivery.reload.delivery_status).to eq 'opened'
    end

    context 'for a failed delivery' do
      let(:user) { create(:user, email: 'Bounce@Example.com') }
      let(:delivery) { create(:delivery, user: user) }
      let(:severity) { 'permanent' }

      before do
        mailgun_event[:'event-data'].merge!(
          event: 'failed',
          severity: severity,
          reason: 'bounce',
          recipient: 'bounce@example.com',
          'delivery-status': { code: 550, description: 'The email account does not exist.' }
        )
      end

      example 'Records a permanent bounce on the user' do
        do_request(mailgun_event)

        expect(response_status).to eq 200
        expect(delivery.reload.delivery_status).to eq 'failed'
        expect(user.reload).to have_attributes(
          email_bounced_at: be_present,
          email_bounce_reason: '550 The email account does not exist.'
        )
      end

      context 'when the email was not tracked as a delivery' do
        let(:delivery_id) { nil }

        example 'Still records the bounce' do
          user # create before the request
          do_request(mailgun_event)

          expect(response_status).to eq 406
          expect(user.reload.email_bounced_at).to be_present
        end
      end

      context 'when the failure is temporary' do
        let(:severity) { 'temporary' }

        example 'Does not record a bounce' do
          do_request(mailgun_event)

          expect(response_status).to eq 200
          expect(user.reload.email_bounced_at).to be_nil
        end
      end
    end

    context '[error] for a non-existing tenant' do
      let!(:cl_tenant_id) { '70abacb2-69e8-4c2d-93cc-c0aeab657f02' }

      example 'returns not_acceptable' do
        do_request(mailgun_event)
        expect(response_status).to eq 406
      end
    end

    context '[error] for a non-existing delivery' do
      let(:delivery_id) { 'ab71f907-d1ab-45b0-996f-9bf596b861b5' }

      example 'returns not_acceptable' do
        do_request(mailgun_event)
        expect(response_status).to eq 406
      end
    end

    context '[error] for a non-matching signature' do
      let(:signature) { 'Ryqqw2p75aFnseL8kjPRgu' }

      example 'returns not_acceptable' do
        do_request(mailgun_event)
        expect(response_status).to eq 406
        # The rejected event leaves the delivery untouched
        expect(delivery.reload.delivery_status).to eq('sent')
      end
    end

    context '[error] without a signature' do
      example 'returns not_acceptable' do
        do_request(mailgun_event.except(:signature))
        expect(response_status).to eq 406
      end
    end

    context '[error] when no Mailgun API key is configured' do
      let(:api_key) { nil }
      let(:signature) { 'irrelevant-without-a-key' }

      example 'returns unauthorized' do
        do_request(mailgun_event)
        expect(response_status).to eq 401
        expect(delivery.reload.delivery_status).to eq('sent')
      end
    end
  end
end
