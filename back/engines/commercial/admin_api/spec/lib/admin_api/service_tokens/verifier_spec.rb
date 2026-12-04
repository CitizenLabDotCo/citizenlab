# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::ServiceTokens::Verifier do
  # The shared test vector: the same file is in each repository that signs or
  # checks service tokens. Do not change it here.
  vector = JSON.parse(Rails.root.join('engines/commercial/admin_api/spec/fixtures/service_token_vector.json').read)

  describe 'the shared test vector' do
    it 'has the fixed header type' do
      expect(vector['typ']).to eq AdminApi::ServiceTokens::TYP
    end

    vector['families'].each do |family_name, family|
      describe "family #{family_name}" do
        let(:verifier) do
          described_class.new(
            registry: AdminApi::ServiceTokens::Registry.new(family['registry']),
            own_name: family['receiver']
          )
        end

        family['tokens'].each do |entry|
          if entry['valid']
            it "accepts the token `#{entry['name']}`" do
              verified = verifier.verify(entry['token'], now: vector['verify_at'])

              expect(verified.claims).to eq family['expected_claims']
              expect(verified.caller.name).to eq family['caller']
            end
          else
            it "refuses the token `#{entry['name']}`" do
              expect { verifier.verify(entry['token'], now: vector['verify_at']) }
                .to raise_error(described_class::InvalidToken)
            end
          end
        end
      end
    end
  end

  describe '#verify' do
    let(:now) { 1_800_000_000 }
    let(:own_name) { 'engage:somewhere' }
    let(:compass) { add_service_caller(name: 'compass:test', key_id: 'key-1') }
    let(:other_compass) { add_service_caller(name: 'compass:other', key_id: 'key-2') }
    let(:verifier) { described_class.new(registry: registry, own_name: own_name) }
    let(:registry) do
      compass
      other_compass
      AdminApi::ServiceTokens::Registry.current
    end

    def token(claims: {}, header: {}, signer: compass)
      service_token(signer, claims: { aud: own_name }.merge(claims), header: header, now: now)
    end

    def expect_refused(token, reason, at: now)
      expect { verifier.verify(token, now: at) }
        .to raise_error(described_class::InvalidToken) { |error| expect(error.reason).to match(reason) }
    end

    it 'returns the caller and the claims of a good token' do
      verified = verifier.verify(token(claims: { tenant: 'abc', sub: 'city.compass.test', jti: 'id-1' }), now: now)

      expect(verified.caller.name).to eq 'compass:test'
      expect(verified).to have_attributes(
        issuer: 'compass:test', tenant_id: 'abc', subject: 'city.compass.test', jti: 'id-1', actor: nil
      )
    end

    it 'gives the `jti` of a refused token, for the log' do
      expect { verifier.verify(token(claims: { aud: 'engage:elsewhere', jti: 'id-2' }), now: now) }
        .to raise_error(described_class::InvalidToken) { |error| expect(error.jti).to eq 'id-2' }
    end

    describe 'step 1: the form, `alg` and `typ`' do
      it 'refuses a value that is not a token' do
        [nil, '', 'abc', 'a.b', 'a.b.c.d', '..'].each { |value| expect_refused(value, /three parts|decoded/) }
      end

      it 'refuses claims that are not an object' do
        segments = token.split('.')
        segments[1] = Base64.urlsafe_encode64('["a"]', padding: false)

        expect_refused(segments.join('.'), /not a JSON object/)
      end

      it 'refuses the algorithm `none`' do
        unsigned = JWT.encode({ iss: 'compass:test', aud: own_name, iat: now, exp: now + 60 }, nil, 'none',
          { typ: AdminApi::ServiceTokens::TYP, kid: 'key-1' })

        expect_refused(unsigned, /alg/)
      end

      it 'refuses HS256 with the public key as the secret, before a key is used' do
        public_pem = compass.private_key.public_to_pem
        forged = JWT.encode({ iss: 'compass:test', aud: own_name, iat: now, exp: now + 60 }, public_pem, 'HS256',
          { typ: AdminApi::ServiceTokens::TYP, kid: 'key-1' })
        allow(registry).to receive(:find).and_call_original

        expect_refused(forged, /alg/)
        expect(registry).not_to have_received(:find)
      end

      it 'refuses each other algorithm in the header' do
        %w[ES384 RS256 es256].each do |alg|
          segments = token.split('.')
          segments[0] = Base64.urlsafe_encode64({ alg: alg, typ: AdminApi::ServiceTokens::TYP, kid: 'key-1' }.to_json, padding: false)

          expect_refused(segments.join('.'), /alg/)
        end
      end

      it 'refuses another `typ` and no `typ`' do
        expect_refused(token(header: { typ: 'JWT' }), /typ/)
        expect_refused(token(header: { typ: nil }), /typ/)
      end
    end

    describe 'step 2: the caller, the key and the signature' do
      it 'refuses a caller that is not in the registry' do
        expect_refused(token(claims: { iss: 'compass:unknown' }), /unknown caller/)
        expect_refused(token(claims: { iss: nil }), /unknown caller/)
        expect_refused(token(claims: { iss: ['compass:test'] }), /unknown caller/)
      end

      it 'refuses a key id that the caller does not have' do
        expect_refused(token(header: { kid: 'key-9' }), /unknown key id/)
        expect_refused(token(header: { kid: nil }), /unknown key id/)
      end

      it 'refuses the key id of another caller' do
        expect_refused(token(header: { kid: 'key-2' }), /unknown key id/)
      end

      it 'refuses a token that another caller signed in the name of this caller' do
        expect_refused(token(signer: other_compass, claims: { iss: 'compass:test' }, header: { kid: 'key-1' }), /signature/)
      end

      it 'refuses a token with changed claims' do
        segments = token.split('.')
        claims = JSON.parse(Base64.urlsafe_decode64(segments[1])).merge('tenant' => 'another')
        segments[1] = Base64.urlsafe_encode64(claims.to_json, padding: false)

        expect_refused(segments.join('.'), /signature/)
      end

      it 'refuses a token with no signature' do
        expect_refused("#{token.split('.').first(2).join('.')}.", /signature/)
      end
    end

    describe 'step 3: `aud`, `exp` and `iat`' do
      it 'refuses another receiver' do
        expect_refused(token(claims: { aud: 'engage:elsewhere' }), /aud/)
        expect_refused(token(claims: { aud: nil }), /aud/)
        expect_refused(token(claims: { aud: [own_name] }), /aud/)
      end

      it 'accepts a token until `exp`, and not at `exp`' do
        expect { verifier.verify(token, now: now + 59) }.not_to raise_error
        expect_refused(token, /expired/, at: now + 60)
      end

      it 'accepts an `iat` of 30 seconds in the future, and not more' do
        expect { verifier.verify(token, now: now - 30) }.not_to raise_error
        expect_refused(token, /iat/, at: now - 31)
      end

      it 'accepts a life of 120 seconds, and not more' do
        expect { verifier.verify(token(claims: { exp: now + 120 }), now: now) }.not_to raise_error
        expect_refused(token(claims: { exp: now + 121 }), /life/)
      end

      it 'refuses a token with no `exp` or no `iat`' do
        expect_refused(token(claims: { exp: nil }), /not a number/)
        expect_refused(token(claims: { iat: nil }), /not a number/)
      end
    end

    it 'checks the signature before the claims' do
      forged = token(signer: other_compass, claims: { iss: 'compass:test', aud: 'engage:elsewhere' }, header: { kid: 'key-1' })

      expect_refused(forged, /signature/)
    end
  end
end
