# frozen_string_literal: true

require 'rails_helper'

describe ContentBuilder::CustomBlocks::RendererClient do
  subject(:client) { described_class.new }

  let(:build_url) { 'http://custom_block_renderer:3100/build' }
  let(:payload) do
    { source: 'export default () => null;', manifest: {}, messages: {}, locales: ['en'] }
  end

  before do
    allow(ENV).to receive(:fetch).and_call_original
    allow(ENV).to receive(:fetch).with('CUSTOM_BLOCK_RENDERER_SECRET', nil).and_return('test-secret')
    stub_const("#{described_class}::RETRY_DELAY_SECONDS", 0)
  end

  describe '#build' do
    it 'returns what the service answered' do
      stub_request(:post, build_url).to_return(
        status: 200,
        body: { ok: true, bundle: 'export default () => null;', diagnostics: [] }.to_json,
        headers: { 'Content-Type' => 'application/json' }
      )

      expect(client.build(**payload)).to include('ok' => true)
    end

    it 'authenticates with the shared secret' do
      stub_request(:post, build_url).to_return(status: 200, body: '{}')

      client.build(**payload)

      expect(a_request(:post, build_url).with(headers: { 'X-Renderer-Secret' => 'test-secret' })).to have_been_made
    end

    it 'sends the source, manifest, messages and locales' do
      stub_request(:post, build_url).to_return(status: 200, body: '{}')

      client.build(**payload)

      expect(a_request(:post, build_url).with(body: payload.to_json)).to have_been_made
    end

    # A build that ran and failed is the model's problem; a service that did not
    # answer is ours, and the two must not look alike to the caller.
    it 'raises Unavailable on a non-success response' do
      stub_request(:post, build_url).to_return(status: 503, body: 'busy')

      expect { client.build(**payload) }
        .to raise_error described_class::Unavailable, /responded with 503/
    end

    it 'raises Unavailable when the service cannot be reached' do
      stub_request(:post, build_url).to_timeout

      expect { client.build(**payload) }.to raise_error described_class::Unavailable, /unreachable/
    end

    it 'raises Unavailable on a response that is not JSON' do
      stub_request(:post, build_url).to_return(status: 200, body: '<html>nope</html>')

      expect { client.build(**payload) }.to raise_error described_class::Unavailable, /not JSON/
    end

    it 'raises Unavailable rather than calling out unauthenticated' do
      allow(ENV).to receive(:fetch).with('CUSTOM_BLOCK_RENDERER_SECRET', nil).and_return(nil)

      expect { client.build(**payload) }
        .to raise_error described_class::Unavailable, /not configured/
      expect(a_request(:post, build_url)).not_to have_been_made
    end
  end

  describe 'retries' do
    it 'tries again when a task is busy, since the next try may reach another one' do
      stub_request(:post, build_url)
        .to_return({ status: 503, body: '{"error":"renderer_busy"}' }, { status: 200, body: '{"ok":true}' })

      expect(client.build(**payload)).to include('ok' => true)
      expect(a_request(:post, build_url)).to have_been_made.twice
    end

    it 'tries again when the connection is refused' do
      stub_request(:post, build_url)
        .to_raise(Errno::ECONNREFUSED).then
        .to_return(status: 200, body: '{"ok":true}')

      expect(client.build(**payload)).to include('ok' => true)
    end

    it 'gives up after a few tries' do
      stub_request(:post, build_url).to_return(status: 503, body: 'busy')

      expect { client.build(**payload) }.to raise_error described_class::Unavailable, /responded with 503/
      expect(a_request(:post, build_url)).to have_been_made.times(described_class::RETRIES + 1)
    end

    # A request that timed out may have done its work, and a render takes up to 90s.
    it 'does not try again after a timeout' do
      stub_request(:post, build_url).to_raise(Net::ReadTimeout)

      expect { client.build(**payload) }.to raise_error described_class::Unavailable, /unreachable/
      expect(a_request(:post, build_url)).to have_been_made.once
    end

    it 'does not try again on other errors' do
      stub_request(:post, build_url).to_return(status: 401, body: 'unauthorized')

      expect { client.build(**payload) }.to raise_error described_class::Unavailable, /responded with 401/
      expect(a_request(:post, build_url)).to have_been_made.once
    end
  end

  describe '#render' do
    let(:render_url) { 'http://custom_block_renderer:3100/render' }
    let(:args) do
      { target: { kind: 'layout', craftjs_json: {} }, locale: 'en', layout_id: 'layout-id',
        app_origin: 'http://localhost:3000', token: 'jwt' }
    end

    # The service reads camelCase; everything else here is snake_case, so this is the
    # one place the two spellings have to line up.
    it 'sends the target with the camelCase keys the service reads' do
      stub_request(:post, render_url).to_return(status: 200, body: '{"ok":true}')

      expect(client.render(**args)).to include('ok' => true)
      expect(a_request(:post, render_url).with(
        headers: { 'X-Renderer-Secret' => 'test-secret' },
        body: hash_including('layoutId' => 'layout-id', 'appOrigin' => 'http://localhost:3000', 'token' => 'jwt')
      )).to have_been_made
    end

    it 'raises Unavailable on a non-success response' do
      stub_request(:post, render_url).to_return(status: 503, body: 'busy')

      expect { client.render(**args) }.to raise_error described_class::Unavailable, /responded with 503/
    end
  end

  describe '#sdk_declarations' do
    let(:sdk_url) { 'http://custom_block_renderer:3100/sdk/v1.d.ts' }

    it 'returns the declarations' do
      stub_request(:get, sdk_url).to_return(status: 200, body: 'declare module "gv-sdk" {}')

      expect(client.sdk_declarations).to eq 'declare module "gv-sdk" {}'
    end

    it 'raises Unavailable on a non-success response' do
      stub_request(:get, sdk_url).to_return(status: 503)

      expect { client.sdk_declarations }.to raise_error described_class::Unavailable
    end
  end

  describe '#up?' do
    it 'is true when the health endpoint answers' do
      stub_request(:get, 'http://custom_block_renderer:3100/health').to_return(status: 200, body: '{}')

      expect(client).to be_up
    end

    it 'is false when it does not' do
      stub_request(:get, 'http://custom_block_renderer:3100/health').to_timeout

      expect(client).not_to be_up
    end
  end
end
