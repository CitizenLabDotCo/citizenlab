# frozen_string_literal: true

require 'rails_helper'

describe ReportBuilder::Composition::ReportComposer do
  # Layer 2's restricted role is cluster-global; provision it idempotently so the
  # composer's queries can be exercised end-to-end, the way the MCP tool's spec does.
  # rubocop:disable RSpec/BeforeAfterAll -- role is cluster-global; set up once.
  before(:all) do
    McpServer::AnalyticsReaderProvisioner.ensure_role!
    Apartment.tenant_names.each { |schema| McpServer::AnalyticsReaderProvisioner.grant!(schema) }
  end
  # rubocop:enable RSpec/BeforeAfterAll

  before do
    SettingsService.new.activate_feature!('llm_reporting')
    allow(ENV).to receive(:fetch).and_call_original
    allow(ENV).to receive(:fetch).with('CUSTOM_BLOCK_RENDERER_SECRET', nil).and_return('test-secret')
    stub_renderer
    allow(ReportBuilder::Composition::Translator).to receive(:new).and_return(translator)
  end

  let(:project) { create(:project) }
  # The composition is what these specs are about; what fills in the other locales
  # afterwards has its own.
  let(:translator) do
    instance_double(ReportBuilder::Composition::Translator, usage: {}).tap do |double|
      allow(double).to receive(:call) { |texts| texts.transform_values { |text| { 'en' => text } } }
    end
  end
  let(:sent_messages) { [] }
  # Minimal stand-ins for the AWS SDK response structs.
  let(:content_block_class) { Struct.new(:text, :tool_use) }
  let(:tool_use_class) { Struct.new(:tool_use_id, :name, :input) }
  let(:response_class) { Struct.new(:output, :stop_reason, :usage) }
  let(:output_class) { Struct.new(:message) }
  let(:message_class) { Struct.new(:role, :content) }
  let(:usage_class) { Struct.new(:input_tokens, :output_tokens, :cache_read_input_tokens, :cache_write_input_tokens) }
  let(:sql) { 'SELECT count(*) AS count FROM reporting_contributions' }
  let(:authored) do
    {
      'title' => 'Contributions',
      'source' => block_source,
      'messages' => { 'en' => { 'total' => 'Contributions' } },
      'config_schema' => { 'type' => 'object', 'properties' => {} },
      'explanation' => {
        'included' => 'Every contribution in this project.',
        'calculation' => 'Each contribution counts once, not each person.'
      }
    }
  end
  let(:block_source) do
    <<~TSX
      import { React, Box, Text, useReportingData } from 'gv-sdk';

      const SQL = `SELECT count(*) AS count FROM reporting_contributions`;

      export default function Block() {
        const { data } = useReportingData(SQL);
        return <Box><Text>{data ? data.rows.length : 0}</Text></Box>;
      }
    TSX
  end
  # text_layout names this phase, so the report is not reviewed for leaving it out.
  let!(:phase) { create(:phase, project: project, title_multiloc: { 'en' => 'The project' }) }
  let(:client) { instance_double(Aws::BedrockRuntime::Client) }
  let(:composer) { described_class.new(project, locale: 'en', client: client) }
  # Checking mints a data token, which BlockChecker only does for an author who may
  # run reporting queries.
  let(:checking_composer) do
    described_class.new(
      project, locale: 'en', client: client, layout_record: create(:layout), author: create(:admin)
    )
  end

  let(:renderer) { instance_double(ContentBuilder::CustomBlocks::RendererClient) }

  # Just enough of a PNG for the checker to read its size off the header.
  let(:png_bytes) { "\x89PNG\r\n\x1a\n".b + [13].pack('N') + 'IHDR'.b + [794, 600].pack('N2') }

  def stub_render(**result)
    allow(ContentBuilder::CustomBlocks::RendererClient).to receive(:new).and_return(renderer)
    allow(renderer).to receive_messages(
      sdk_declarations: "declare module 'gv-sdk' {}",
      render: {
        'checks' => [], 'errors' => [], 'console' => [], 'failedRequests' => [], 'screenshot' => nil
      }.merge(result.transform_keys(&:to_s))
    )
  end

  def respond_with(content_blocks, stop_reason, usage: nil)
    response_class.new(
      output_class.new(message_class.new('assistant', content_blocks)),
      stop_reason,
      usage || usage_class.new(100, 20, 0, 0)
    )
  end

  def tool_call(name, input, id: 'tu_1')
    respond_with([content_block_class.new(nil, tool_use_class.new(id, name, input))], 'tool_use')
  end

  # A first write is just a patch that carries every node.
  def write_layout(layout, id: 'tu_layout')
    tool_call('patch_layout', { 'nodes' => layout }, id: id)
  end

  # The model stopping is what ends a run, so most stubs finish with this.
  def done(text = 'Wrote the report.')
    respond_with([content_block_class.new(text, nil)], 'end_turn')
  end

  # Blocks are compiled and checked by the renderer before anything is stored,
  # so every authoring path goes through it. The default is a clean build; the specs
  # that care about failure re-stub it.
  def stub_renderer(ok: true, diagnostics: [])
    stub_request(:get, 'http://custom_block_renderer:3100/sdk/v1.d.ts').to_return(
      status: 200, body: "declare module 'gv-sdk' { export const Box: unknown; }"
    )
    stub_request(:post, 'http://custom_block_renderer:3100/build').to_return(
      status: 200,
      body: {
        ok: ok,
        bundle: ok ? 'export default function Block(){return null}' : nil,
        manifest: { 'queries' => [sql] },
        diagnostics: diagnostics,
        toolchain: { 'esbuild' => '0.28.2', 'typescript' => '5.7.3', 'sdk' => 'v1' }
      }.to_json,
      headers: { 'Content-Type' => 'application/json' }
    )
  end

  # The composer appends to one messages array, so a plain spy records every call
  # as the array's final state. Snapshot what each call was actually sent.
  def stub_converse(*responses)
    allow(client).to receive(:converse) do |args|
      sent_messages << args[:messages].deep_dup
      responses.length > 1 ? responses.shift : responses.first
    end
  end

  def last_tool_result
    sent_messages.last.last[:content].first[:tool_result]
  end

  # Every tool result the model was sent, oldest first. A run now ends when the model
  # stops rather than when a tool returns a layout, so the result a spec cares about
  # is usually not the last one.
  def tool_results
    sent_messages.flatten.flat_map { |m| m[:content] || [] }.filter_map { |c| c[:tool_result] }
  end

  def node(resolved_name, props, parent: 'ROOT')
    {
      'type' => { 'resolvedName' => resolved_name },
      'nodes' => [],
      'props' => props,
      'custom' => {},
      'hidden' => false,
      'parent' => parent,
      'isCanvas' => false,
      'displayName' => resolved_name,
      'linkedNodes' => {}
    }
  end

  def layout_with(nodes)
    {
      'ROOT' => {
        'type' => 'div',
        'nodes' => nodes.keys,
        'props' => { 'id' => 'e2e-content-builder-frame' },
        'custom' => {},
        'hidden' => false,
        'isCanvas' => true,
        'displayName' => 'div',
        'linkedNodes' => {}
      }
    }.merge(nodes)
  end

  def text_layout
    layout_with('textnode01' => node('TextMultiloc', { 'text' => { 'en' => '<h2>The project</h2>' } }))
  end

  describe '#compose' do
    it 'returns the report the patches built' do
      stub_converse(write_layout(text_layout), done)

      expect(composer.compose).to eq text_layout
    end

    # The run writes one language; the rest of the platform's are filled in after it.
    # The stand-in above answers in one locale, so this example uses its own.
    it 'hands back a layout whose text carries every platform language' do
      allow(translator).to receive(:call) do |texts|
        texts.transform_values { |text| { 'en' => text, 'nl-NL' => "NL #{text}" } }
      end
      stub_converse(write_layout(text_layout), done)

      text = composer.compose.dig('textnode01', 'props', 'text')

      expect(text).to eq('en' => '<h2>The project</h2>', 'nl-NL' => 'NL <h2>The project</h2>')
    end

    it 'gives the model the reporting schema, the widget reference, the SDK and the platform' do
      stub_converse(write_layout(text_layout), done)

      composer.compose

      expect(client).to have_received(:converse).at_least(:once) do |args|
        system_prompt = args[:system].first[:text]
        expect(system_prompt).to include 'reporting_contributions'
        expect(system_prompt).to include ReportBuilder::Craftjs::LayoutWidgets::DOCS['CustomBlock']
        expect(system_prompt).to include "declare module 'gv-sdk'"
        expect(system_prompt).to include 'Platform locales'
        expect(args[:tool_config][:tools].filter_map { |tool| tool.dig(:tool_spec, :name) })
          .to eq %w[
            run_reporting_sql_query author_chart_block edit_source check get_layout patch_layout read_docs
          ]
      end
    end

    # The system prompt is the same for every report on the platform; what is about
    # this one comes in the first turn, after the cached prefix.
    it 'puts the project in the first user message, not the system prompt' do
      stub_converse(write_layout(text_layout), done)

      composer.compose

      first_turn = sent_messages.first.first
      expect(first_turn[:role]).to eq 'user'
      expect(first_turn[:content].first[:text]).to include project.title_multiloc['en']
      expect(client).to have_received(:converse).at_least(:once) do |args|
        expect(args[:system].first[:text]).not_to include project.title_multiloc['en']
      end
    end

    it 'says so in the prompt when the SDK declarations cannot be read' do
      stub_request(:get, 'http://custom_block_renderer:3100/sdk/v1.d.ts').to_return(status: 503)
      stub_converse(write_layout(text_layout), done)

      composer.compose

      expect(client).to have_received(:converse).at_least(:once) do |args|
        expect(args[:system].first[:text]).to include 'cannot be read right now'
      end
    end

    it 'marks the unchanging prefix so the provider can cache it' do
      stub_converse(write_layout(text_layout), done)

      composer.compose

      expect(client).to have_received(:converse).at_least(:once) do |args|
        expect(args[:system].last).to eq(cache_point: { type: 'default' })
        expect(args[:tool_config][:tools].last).to eq(cache_point: { type: 'default' })
      end
    end

    it 'tells the model the report is printed, which is what the charts are sized for' do
      stub_converse(write_layout(text_layout), done)

      composer.compose

      expect(client).to have_received(:converse).at_least(:once) do |args|
        system_prompt = args[:system].first[:text]
        expect(system_prompt).to include 'A4'
        expect(system_prompt).to include 'never split across a page break'
        expect(system_prompt).to include 'only be read from a tooltip'
      end
    end

    describe 'run_reporting_sql_query' do
      it 'runs the query and hands back the columns and rows' do
        stub_converse(
          tool_call('run_reporting_sql_query',
            { 'query' => 'SELECT count(*) AS contributions FROM reporting_contributions' }),
          write_layout(text_layout),
          done
        )

        composer.compose

        expect(tool_results.first[:status]).to eq 'success'
        expect(tool_results.first[:content].first[:text]).to include 'contributions'
      end

      describe 'the rows it reads' do
        let(:other_project) { create(:project) }

        before do
          create(:idea, project: project)
          create_list(:idea, 2, project: other_project)
          stub_converse(
            tool_call('run_reporting_sql_query', { 'query' => 'SELECT count(*) AS inputs FROM reporting_inputs' }),
            write_layout(text_layout),
            done
          )
        end

        def inputs_read_for(author)
          described_class.new(project, locale: 'en', client: client, author: author).compose
          tool_results.first[:content].first[:text]
        end

        it 'reads the reported project only for an admin' do
          expect(inputs_read_for(create(:admin))).to include '"inputs":1'
        end

        it 'reads the reported project only for a moderator of it and of another project' do
          moderator = create(:project_moderator, projects: [project, other_project])

          expect(inputs_read_for(moderator)).to include '"inputs":1'
        end

        it 'reads the reported project for a moderator of the space it is in' do
          space = create(:space)
          project.update!(space: space)
          other_project.update!(space: create(:space))
          moderator = create(:space_moderator, spaces: [space])

          expect(inputs_read_for(moderator)).to include '"inputs":1'
        end

        it 'reads nothing for a moderator of another project' do
          moderator = create(:project_moderator, projects: [other_project])

          expect(inputs_read_for(moderator)).to include '"inputs":0'
        end

        it 'reads nothing without an author' do
          expect(inputs_read_for(nil)).to include '"inputs":0'
        end
      end

      it 'hands back the SQL sandbox rejection rather than running it' do
        stub_converse(
          tool_call('run_reporting_sql_query', { 'query' => 'SELECT * FROM users' }),
          write_layout(text_layout),
          done
        )

        composer.compose

        expect(tool_results.first[:status]).to eq 'error'
        expect(tool_results.first[:content].first[:text]).to include 'rejected'
      end
    end

    describe 'author_chart_block' do
      it 'stores the block and answers with the id to place' do
        allow(client).to receive(:converse) do |args|
          sent_messages << args[:messages].deep_dup
          if sent_messages.size == 1
            tool_call('author_chart_block', authored)
          else
            write_layout(layout_with(
              'chartnode1' => node('CustomBlock', {
                'blockId' => ContentBuilder::CustomBlock.last.id, 'version' => 1
              })
            ))
          end
        end

        expect { composer.compose }
          .to change(ContentBuilder::CustomBlock, :count).by(1)
          .and change(ContentBuilder::CustomBlockVersion, :count).by(1)

        version = ContentBuilder::CustomBlockVersion.last
        expect(version.bundle).to eq 'export default function Block(){return null}'
        expect(version.manifest['queries']).to eq [sql]
      end

      it 'discards a chart the finished layout does not use' do
        stub_converse(tool_call('author_chart_block', authored), write_layout(text_layout), done)

        expect { composer.compose }.not_to change(ContentBuilder::CustomBlock, :count)
      end

      # The build is what decides; the composer's job is to pass its verdict back in a
      # form the model can act on rather than swallowing it.
      it 'hands a failed build back as a correctable tool error' do
        stub_renderer(
          ok: false,
          diagnostics: [
            { 'kind' => 'lint', 'line' => 2, 'rule' => 'no-network', 'message' => 'No fetch in a block.' }
          ]
        )
        stub_converse(tool_call('author_chart_block', authored), write_layout(text_layout), done)

        expect { composer.compose }.not_to change(ContentBuilder::CustomBlock, :count)
        expect(tool_results.first[:status]).to eq 'error'
        expect(tool_results.first[:content].first[:text]).to include 'no-network'
        expect(tool_results.first[:content].first[:text]).to include 'line 2'
      end

      it 'hands back a caption that claims a share in words' do
        captioned = authored.merge('messages' => { 'en' => { 'total' => 'The majority visit at least once a week.' } })
        stub_converse(tool_call('author_chart_block', captioned), write_layout(text_layout, id: 'tu_2'), done)

        composer.compose

        expect(tool_results.first[:content].first[:text]).to include(
          'Stored.', "state a quantity in words:\n- The majority visit at least once a week."
        )
      end

      context 'when the chart reads an admin-only view' do
        let(:sql) { 'SELECT count(*) AS count FROM reporting_staff_activities' }

        it 'refuses it for an admin too, because the report reads its project only' do
          stub_converse(tool_call('author_chart_block', authored), write_layout(text_layout), done)

          expect { described_class.new(project, locale: 'en', client: client, author: create(:admin)).compose }
            .not_to change(ContentBuilder::CustomBlock, :count)
          expect(tool_results.first[:status]).to eq 'error'
          expect(tool_results.first[:content].first[:text]).to include 'reporting_staff_activities'
        end
      end

      it 'says so plainly when the block cannot be checked at all' do
        stub_request(:post, 'http://custom_block_renderer:3100/build').to_timeout
        stub_converse(tool_call('author_chart_block', authored), write_layout(text_layout), done)

        composer.compose

        expect(tool_results.first[:content].first[:text]).to include 'cannot be checked right now'
      end
    end

    describe 'a reply cut off by the output token limit' do
      def truncated(name, input, id: 'tu_cut')
        respond_with([content_block_class.new(nil, tool_use_class.new(id, name, input))], 'max_tokens')
      end

      # The fragment parses, so it reaches the tool looking like a real argument. A
      # half-written layout is a layout with most of the report missing.
      it 'does not apply a layout out of a truncated reply' do
        half = layout_with('textnode01' => node('TextMultiloc', { 'text' => { 'en' => '<p>Half</p>' } }))
        stub_converse(
          truncated('set_layout', { 'layout' => half }),
          write_layout(text_layout, id: 'tu_2')
        )

        expect(composer.compose).to eq text_layout
      end

      it 'tells the model the call was not run, and why' do
        stub_converse(
          truncated('set_layout', { 'layout' => text_layout }),
          write_layout(text_layout, id: 'tu_2')
        )

        composer.compose

        cut_off = sent_messages.flatten.flat_map { |m| m[:content] || [] }
          .filter_map { |c| c[:tool_result] }
          .find { |r| r[:content].first[:text].to_s.include?('cut off') }
        expect(cut_off).to be_present
        expect(cut_off[:status]).to eq 'error'
      end

      # Bedrock rejects the next request if a tool call went unanswered, so the
      # truncation has to come back as a tool result, not a plain message.
      it 'answers every tool call the truncated reply had started' do
        stub_converse(
          respond_with(
            [
              content_block_class.new(nil, tool_use_class.new('tu_a', 'set_layout', { 'layout' => text_layout })),
              content_block_class.new(nil, tool_use_class.new('tu_b', 'set_layout', { 'layout' => text_layout }))
            ],
            'max_tokens'
          ),
          write_layout(text_layout, id: 'tu_2')
        )

        composer.compose

        answered = sent_messages.flatten.flat_map { |m| m[:content] || [] }
          .filter_map { |c| c.dig(:tool_result, :tool_use_id) }
        expect(answered).to include('tu_a', 'tu_b')
      end

      it 'nudges when the truncated reply had not started a tool call yet' do
        stub_converse(
          respond_with([content_block_class.new('Thinking about it', nil)], 'max_tokens'),
          write_layout(text_layout, id: 'tu_2')
        )

        expect(composer.compose).to eq text_layout
      end
    end

    describe 'when no valid layout is produced' do
      it 'fails loudly rather than saving an empty report' do
        stub_converse(respond_with([content_block_class.new('no tools for me', nil)], 'end_turn'))

        expect { composer.compose }.to raise_error described_class::ComposeError
      end

      # Paid rounds and a pile of built charts, and the report never gets written: the
      # blocks would be unreachable from any layout and undeletable from the UI.
      it 'discards charts it authored before giving up' do
        allow(client).to receive(:converse) do |args|
          sent_messages << args[:messages].deep_dup
          if sent_messages.size == 1
            tool_call('author_chart_block', authored)
          else
            respond_with([content_block_class.new('I give up', nil)], 'end_turn')
          end
        end

        expect { suppress(described_class::ComposeError) { composer.compose } }
          .not_to change(ContentBuilder::CustomBlock, :count)
      end

      it 'discards them too when the provider throws mid-run' do
        allow(client).to receive(:converse) do |args|
          sent_messages << args[:messages].deep_dup
          raise Aws::BedrockRuntime::Errors::ValidationException.new(nil, 'nope') if sent_messages.size > 1

          tool_call('author_chart_block', authored)
        end

        expect { suppress(Aws::BedrockRuntime::Errors::ValidationException) { composer.compose } }
          .not_to change(ContentBuilder::CustomBlock, :count)
      end
    end

    describe 'building a report over several patches' do
      let(:first_patch) do
        { 'ROOT' => text_layout['ROOT'].merge('nodes' => ['textnode01']),
          'textnode01' => node('TextMultiloc', { 'text' => { 'en' => '<p>Opening</p>' } }) }
      end
      let(:second_patch) do
        { 'ROOT' => text_layout['ROOT'].merge('nodes' => %w[textnode01 textnode02]),
          'textnode02' => node('TextMultiloc', { 'text' => { 'en' => '<p>Closing</p>' } }) }
      end

      it 'keeps what earlier patches wrote' do
        stub_converse(
          tool_call('patch_layout', { 'nodes' => first_patch }),
          tool_call('patch_layout', { 'nodes' => second_patch }, id: 'tu_2'),
          done
        )

        expect(composer.compose.keys).to contain_exactly('ROOT', 'textnode01', 'textnode02')
      end

      it 'answers a patch with the report as it now reads' do
        stub_converse(tool_call('patch_layout', { 'nodes' => first_patch }), done)

        composer.compose

        expect(tool_results.first[:content].first[:text]).to include 'textnode01'
      end

      it 'leaves the report alone when a patch does not validate' do
        stub_converse(
          tool_call('patch_layout', { 'nodes' => first_patch }),
          tool_call('patch_layout', { 'nodes' => { 'textnode02' => 'not a node' } }, id: 'tu_2'),
          done
        )

        expect(composer.compose.keys).to contain_exactly('ROOT', 'textnode01')
      end

      it 'removes a node the model asks to delete' do
        stub_converse(
          tool_call('patch_layout', { 'nodes' => first_patch.merge(second_patch) }),
          tool_call('patch_layout', {
            'nodes' => { 'ROOT' => text_layout['ROOT'].merge('nodes' => ['textnode01']) },
            'delete_node_ids' => ['textnode02']
          }, id: 'tu_2'),
          done
        )

        expect(composer.compose.keys).to contain_exactly('ROOT', 'textnode01')
      end

      # The failure this replaced: a run that used every round wrote nothing at all,
      # throwing away the charts it had paid to build along with the report.
      it 'keeps an unfinished report when it runs out of rounds' do
        stub_converse(tool_call('patch_layout', { 'nodes' => first_patch }))

        expect(composer.compose.keys).to contain_exactly('ROOT', 'textnode01')
      end
    end

    describe 'check' do
      it 'renders the report and hands back what the browser saw' do
        stub_render(checks: [{ 'id' => 'has_height', 'ok' => false, 'message' => 'Only 4px tall.' }])
        stub_converse(write_layout(text_layout), tool_call('check', {}, id: 'tu_2'), done)

        checking_composer.compose

        expect(tool_results.last[:status]).to eq 'error'
        expect(tool_results.last[:content].first[:text]).to include 'has_height'
      end

      it 'hands the model the screenshot when a check failed' do
        stub_render(
          checks: [{ 'id' => 'no_overflow', 'ok' => false, 'message' => 'Too wide.' }],
          screenshot: Base64.strict_encode64(png_bytes)
        )
        stub_converse(write_layout(text_layout), tool_call('check', {}, id: 'tu_2'), done)

        checking_composer.compose

        # The result itself stays text (an error result may hold nothing else); the
        # picture follows it. The provider gets bytes; the run keeps text it can store.
        # The review pass that follows is a conversation of its own, so look across
        # every call, not just the last.
        answer = sent_messages.flatten.find { |m| m[:content].any? { |c| c[:image] } }
        expect(answer[:content].map(&:keys).first(2)).to eq [[:tool_result], [:image]]
        expect(answer[:content].first[:tool_result][:status]).to eq 'error'
        expect(answer[:content][1][:image]).to include(format: 'png')
        expect(answer[:content][1][:image][:source][:bytes]).to eq png_bytes
        kept = checking_composer.transcript.flat_map { |m| m[:content] }.find { |c| c[:image] }
        expect(kept[:image][:source][:bytes]).to eq Base64.strict_encode64(png_bytes)
      end

      it 'hands over the screenshot when asked, even though every check passed' do
        stub_render(checks: [], screenshot: Base64.strict_encode64(png_bytes))
        stub_converse(
          write_layout(text_layout), tool_call('check', { 'include_screenshot' => true }, id: 'tu_2'), done
        )

        checking_composer.compose

        expect(tool_results.last[:status]).to eq 'success'
        answer = sent_messages.flatten.find { |m| m[:content].any? { |c| c[:image] } }
        expect(answer[:content].map(&:keys).first(2)).to eq [[:tool_result], [:image]]
      end

      it 'keeps the picture to itself when every check passed and nobody asked' do
        stub_render(checks: [], screenshot: Base64.strict_encode64(png_bytes))
        stub_converse(write_layout(text_layout), tool_call('check', {}, id: 'tu_2'), done)

        checking_composer.compose

        expect(sent_messages.flatten.flat_map { |m| m[:content] }).to all(satisfy { |c| !c.key?(:image) })
      end

      it 'renders one part of the report when given a node' do
        stub_render
        stub_converse(
          write_layout(text_layout), tool_call('check', { 'node_id' => 'textnode01' }, id: 'tu_2'), done
        )

        checking_composer.compose

        expect(renderer).to have_received(:render).with(
          hash_including(target: hash_including(kind: 'layout', craftjs_json: hash_including('ROOT', 'textnode01')))
        ).at_least(:once)
      end

      it 'says when there is no such node' do
        stub_render
        stub_converse(write_layout(text_layout), tool_call('check', { 'node_id' => 'ghost' }, id: 'tu_2'), done)

        checking_composer.compose

        expect(tool_results.last[:content].first[:text]).to include 'no node ghost'
      end

      it 'refuses to check a block this run never authored' do
        stub_render
        stub_converse(
          write_layout(text_layout),
          tool_call('check', { 'block_id' => SecureRandom.uuid }, id: 'tu_2'),
          done
        )

        checking_composer.compose

        expect(tool_results.last[:content].first[:text]).to include 'was authored in this run'
      end

      it 'says checking is off when there is no layout to check against' do
        stub_converse(write_layout(text_layout), tool_call('check', {}, id: 'tu_2'), done)

        composer.compose

        expect(tool_results.last[:content].first[:text]).to include 'not available'
      end
    end

    describe 'edit_source' do
      # The saving the tool exists for: a one-word fix costs a few hundred output
      # tokens instead of the whole file.
      it 'writes a new version of a chart it authored' do
        # The block id is only known once the chart is stored, so the replies are
        # built per round rather than queued up front.
        allow(client).to receive(:converse) do |args|
          sent_messages << args[:messages].deep_dup
          case sent_messages.size
          when 1 then tool_call('author_chart_block', authored)
          when 2
            tool_call('edit_source', {
              'block_id' => ContentBuilder::CustomBlock.last.id,
              'find' => 'data.rows.length',
              'replace' => 'data.rows.length * 1'
            }, id: 'tu_2')
          else done
          end
        end

        suppress(described_class::ComposeError) { composer.compose }

        expect(tool_results.last[:content].first[:text]).to include 'Edited'
      end

      it 'refuses to edit a block this run never authored' do
        stub_converse(
          tool_call('edit_source', {
            'block_id' => SecureRandom.uuid, 'find' => 'a', 'replace' => 'b'
          }),
          write_layout(text_layout),
          done
        )

        composer.compose

        expect(tool_results.first[:status]).to eq 'error'
        expect(tool_results.first[:content].first[:text]).to include 'was authored in this run'
      end
    end

    describe 'the automatic review when the model stops' do
      # Believing the report is finished is not the same as seeing it render.
      it 'renders what was written and accepts it when nothing is wrong' do
        stub_render(checks: [{ 'id' => 'mounted', 'ok' => true, 'message' => 'ok' }])
        stub_converse(write_layout(text_layout), done)

        expect(checking_composer.compose).to eq text_layout
        expect(renderer).to have_received(:render).once
      end

      it 'gives the model one round to fix what the render found' do
        stub_render(checks: [{ 'id' => 'no_overflow', 'ok' => false, 'message' => 'Too wide.' }])
        fixed = {
          'ROOT' => text_layout['ROOT'].merge('nodes' => %w[textnode01 textnode09]),
          'textnode09' => node('TextMultiloc', { 'text' => { 'en' => '<p>Narrower</p>' } })
        }
        stub_converse(
          write_layout(text_layout),
          done,
          tool_call('patch_layout', { 'nodes' => fixed }, id: 'tu_fix'),
          done('Narrowed it.')
        )

        expect(checking_composer.compose.keys).to include 'textnode09'
      end

      it 'asks for the phases the report never names, in a whole-project report' do
        create(:phase, project: project, title_multiloc: { 'en' => 'Council decision' },
          start_at: phase.end_at + 1.day, end_at: phase.end_at + 30.days)
        stub_converse(write_layout(text_layout), done, done('Named under another title.'))

        composer.compose

        asked = sent_messages.last.first[:content].first[:text]
        expect(asked).to include 'not named anywhere in the report: Council decision.'
        expect(asked).not_to include 'I rendered the report'
      end

      it 'does not ask a phase report for the other phases' do
        create(:phase, project: project, title_multiloc: { 'en' => 'Council decision' },
          start_at: phase.end_at + 1.day, end_at: phase.end_at + 30.days)
        stub_converse(write_layout(text_layout), done)

        described_class.new(project, locale: 'en', client: client, phase: phase).compose

        expect(client).to have_received(:converse).twice
      end

      # A renderer that is down reports a failed check like any other, but it has said
      # nothing about the report, so there is nothing for the model to repair.
      it 'does not open a repair conversation when the renderer is down' do
        stub_render
        allow(renderer).to receive(:render)
          .and_raise(ContentBuilder::CustomBlocks::RendererClient::Unavailable, 'down')
        stub_converse(write_layout(text_layout), done)

        expect(checking_composer.compose).to eq text_layout
        # Two rounds to write it, and no third to repair what was never checked.
        expect(client).to have_received(:converse).twice
      end

      # The review is an extra pass over a report that is already written and valid.
      it 'keeps the finished report when the provider throws during the review' do
        stub_render(checks: [{ 'id' => 'no_overflow', 'ok' => false, 'message' => 'Too wide.' }])
        allow(ErrorReporter).to receive(:report)
        rounds = 0
        allow(client).to receive(:converse) do |args|
          sent_messages << args[:messages].deep_dup
          rounds += 1
          raise StandardError, 'rate exceeded' if rounds > 2

          rounds == 1 ? write_layout(text_layout) : done
        end

        expect(checking_composer.compose).to eq text_layout
        expect(checking_composer.stopped_because).to eq 'done'
        expect(ErrorReporter).to have_received(:report)
      end

      it 'keeps the report when the model will not improve on it, and takes that for an answer' do
        stub_render(checks: [{ 'id' => 'no_overflow', 'ok' => false, 'message' => 'Too wide.' }])
        stub_converse(write_layout(text_layout), done, done('That is as good as it gets.'))

        expect(checking_composer.compose).to eq text_layout
        # Two rounds to write, one to decline: no nudging it to fix what it declined to.
        expect(client).to have_received(:converse).exactly(3).times
      end
    end

    describe 'the record of the run' do
      it 'keeps every message in order, so a failed run can be read back' do
        stub_converse(write_layout(text_layout), done)

        composer.compose

        expect(composer.transcript.first).to include(role: 'user')
        expect(composer.transcript.map { |m| m[:role] }).to include 'assistant'
      end

      it 'keeps the review conversation in the record as well' do
        stub_render(checks: [{ 'id' => 'no_overflow', 'ok' => false, 'message' => 'Too wide.' }])
        stub_converse(write_layout(text_layout), done, done('That is as good as it gets.'))

        checking_composer.compose

        texts = checking_composer.transcript.flat_map { |m| m[:content] }.filter_map { |c| c[:text] }
        expect(texts.first).to include 'Generate the report.'
        expect(texts).to include a_string_including('I checked the report you just wrote')
        expect(texts.last).to eq 'That is as good as it gets.'
      end

      it 'adds up what the run cost' do
        stub_converse(write_layout(text_layout), done)

        composer.compose

        expect(composer.usage['input_tokens']).to eq 200
        expect(composer.usage['output_tokens']).to eq 40
      end

      it 'says the run finished because the model stopped' do
        stub_converse(write_layout(text_layout), done)

        composer.compose

        expect(composer.stopped_because).to eq 'done'
      end

      it 'says the run ran out of rounds' do
        stub_converse(tool_call('patch_layout', { 'nodes' => text_layout }))

        composer.compose

        expect(composer.stopped_because).to eq 'round_cap'
      end

      it 'keeps the transcript of a run that wrote nothing' do
        stub_converse(respond_with([content_block_class.new('no tools for me', nil)], 'end_turn'))

        suppress(described_class::ComposeError) { composer.compose }

        expect(composer.transcript).not_to be_empty
        expect(composer.stopped_because).to eq 'round_cap'
      end

      it 'stops when the turn has used up its hour, and keeps what was written' do
        stub_converse(write_layout(text_layout), tool_call('get_layout', {}, id: 'tu_2'), done)
        # The clock is read between rounds; here it runs out after the first.
        allow(composer).to receive(:turn_over?).and_return(false, true)

        expect(composer.compose).to eq text_layout
        expect(composer.stopped_because).to eq 'timeout'
        expect(client).to have_received(:converse).once
      end

      it 'stops when the admin pressed stop, and keeps what was written' do
        run = create(:report_run, report: create(:report, project: project), stopped_because: nil)
        composer = described_class.new(project, locale: 'en', client: client, run_record: run)
        allow(client).to receive(:converse) do |args|
          sent_messages << args[:messages].deep_dup
          run.update!(cancel_requested_at: Time.current)
          write_layout(text_layout)
        end

        expect(composer.compose).to eq text_layout
        expect(composer.stopped_because).to eq 'cancelled'
        expect(client).to have_received(:converse).once
      end

      # A run that dies leaves what it did, instead of a record written only at the end.
      it 'writes each round to the report conversation as it happens' do
        run = create(:report_run, report: create(:report, project: project), stopped_because: nil)
        composer = described_class.new(project, locale: 'en', client: client, run_record: run)
        stub_converse(write_layout(text_layout), done)

        composer.compose

        brief, patch, reply = run.messages.to_a
        expect([brief, patch, reply].map(&:role)).to eq %w[user assistant assistant]
        expect(brief.content).to include 'Generate the report.'
        expect(patch).to have_attributes(input_tokens: 100, output_tokens: 20)
        expect(patch.tool_calls.sole).to have_attributes(name: 'patch_layout', status: 'auto_executed')
        expect(reply.content).to eq 'Wrote the report.'
      end

      it 'fails a cancelled run that had written nothing, and says why' do
        run = create(:report_run, report: create(:report, project: project), stopped_because: nil)
        composer = described_class.new(project, locale: 'en', client: client, run_record: run)
        allow(client).to receive(:converse) do
          run.update!(cancel_requested_at: Time.current)
          tool_call('get_layout', {})
        end

        expect { composer.compose }.to raise_error(described_class::ComposeError, /cancelled/)
        expect(composer.stopped_because).to eq 'cancelled'
      end

      it 'does not let the review pass change a finished run into one that ran out of rounds' do
        stub_render(checks: [{ 'id' => 'no_overflow', 'ok' => false, 'message' => 'Too wide.' }])
        stub_converse(write_layout(text_layout), done, tool_call('get_layout', {}, id: 'tu_r'))

        checking_composer.compose

        expect(checking_composer.stopped_because).to eq 'done'
      end
    end

    describe 'checkpoints' do
      let(:report) { create(:report, project: project) }
      let(:run) { create(:report_run, report: report, stopped_because: nil) }
      let(:composer) { described_class.new(project, locale: 'en', client: client, run_record: run) }

      it 'writes the layout to the run after a patch, and leaves the report alone until the end' do
        stored = report.layout.craftjs_json
        seen = nil
        rounds = 0
        allow(client).to receive(:converse) do
          next write_layout(text_layout) if (rounds += 1) == 1

          seen = [run.reload.checkpoint, report.layout.reload.craftjs_json]
          done
        end

        composer.compose

        expect(seen.first).to include('layout' => text_layout, 'phase' => 'compose', 'rounds' => { 'compose' => 1 })
        expect(seen.last).to eq stored
      end

      it 'shows a sign of life with every checkpoint' do
        beats = 0
        composer = described_class.new(
          project, locale: 'en', client: client, run_record: run, heartbeat: -> { beats += 1 }
        )
        run.update_columns(updated_at: 2.hours.ago)
        stub_converse(tool_call('get_layout', {}), write_layout(text_layout), done)

        composer.compose

        # One for each round, and one for the patch.
        expect(beats).to eq 4
        expect(run.reload.updated_at).to be > 1.minute.ago
      end

      it 'has the patch in the checkpoint before its result is on record' do
        stub_converse(write_layout(text_layout), done)
        status_at_checkpoint = nil
        allow(run).to receive(:update!).and_wrap_original do |update, *args, **attributes|
          if attributes.dig(:checkpoint, 'layout').present?
            status_at_checkpoint ||= AIAssistant::ToolCall.sole.status
          end
          update.call(*args, **attributes)
        end

        composer.compose

        expect(status_at_checkpoint).to eq 'pending'
        expect(AIAssistant::ToolCall.sole).to be_auto_executed
      end

      # Told as a tool error, the model would patch again on a layout a resume lacks.
      it 'ends the attempt when a checkpoint cannot be written, instead of telling the model' do
        stub_converse(write_layout(text_layout), done)
        allow(run).to receive(:update!).and_call_original
        allow(run).to receive(:update!)
          .with(hash_including(checkpoint: hash_including('layout' => text_layout)))
          .and_raise(ActiveRecord::StatementInvalid, 'gone')

        expect { composer.compose }.to raise_error(ActiveRecord::StatementInvalid)
        expect(client).to have_received(:converse).once
      end

      it 'never writes one without a run record' do
        stub_converse(write_layout(text_layout), done)
        expect_any_instance_of(AIAssistant::Run).not_to receive(:update!)

        described_class.new(project, locale: 'en', client: client).compose
      end

      it 'keeps the charts of a recorded run when an attempt fails' do
        allow(client).to receive(:converse) do
          next tool_call('author_chart_block', authored) if ContentBuilder::CustomBlock.none?

          raise StandardError, 'rate exceeded'
        end

        expect { composer.compose }.to raise_error(StandardError, 'rate exceeded')
        expect(ContentBuilder::CustomBlock.count).to eq 1
      end
    end

    describe 'resuming a run' do
      let(:report) { create(:report, project: project) }
      let(:run) { create(:report_run, report: report, stopped_because: nil) }

      def composer_for(run, **)
        described_class.new(project, locale: 'en', client: client, run_record: run, **)
      end

      # Interrupt is not a StandardError, so nothing in the composer rescues it: the
      # attempt ends as it would for a killed process.
      def interrupted_attempt(*responses, composer: composer_for(run))
        allow(client).to receive(:converse) { responses.shift || raise(Interrupt) }
        expect { composer.compose }.to raise_error(Interrupt)
      end

      def texts_of(message)
        message[:content].filter_map { |block| block[:text] }.join("\n")
      end

      it 'starts the run when there is nothing to continue from' do
        stub_converse(write_layout(text_layout), done)

        expect(composer_for(run).compose(resume: true)).to eq text_layout
        expect(texts_of(sent_messages.first.first)).to include 'Generate the report.'
      end

      it 'continues from the checkpoint and the recorded conversation, without exploring again' do
        interrupted_attempt(write_layout(text_layout))
        stub_converse(done)

        expect(composer_for(run.reload).compose(resume: true)).to eq text_layout

        expect(client).to have_received(:converse).exactly(3).times
        resumed = sent_messages.sole
        expect(resumed.pluck(:role)).to eq %w[user assistant user]
        expect(texts_of(resumed.first)).to include 'Generate the report.'
        expect(resumed.second[:content].sole.dig(:tool_use, :name)).to eq 'patch_layout'
        expect(resumed.last[:content].first.dig(:tool_result, :status)).to eq 'success'
        expect(texts_of(resumed.last)).to include('was interrupted', '31 rounds left')
        expect(run.messages.where(role: 'user').pluck(:content))
          .to match [include('Generate the report.'), include('was interrupted')]
      end

      it 'answers a call the kill left unanswered as interrupted' do
        composer = composer_for(run)
        allow(composer).to receive(:read_layout).and_raise(Interrupt)
        interrupted_attempt(tool_call('get_layout', {}), composer: composer)
        stub_converse(write_layout(text_layout), done)

        composer_for(run.reload).compose(resume: true)

        result = sent_messages.first.last[:content].first[:tool_result]
        expect(result).to include(status: 'error')
        expect(result[:content].first[:text]).to include 'interrupted'
      end

      it 'can place a chart the earlier attempt wrote, and clears up one it left unplaced' do
        interrupted_attempt(tool_call('author_chart_block', authored))
        placed = ContentBuilder::CustomBlock.sole
        # Stored, but the kill came before its result was on record.
        orphan = create(:custom_block_version, run_id: run.id).custom_block
        with_chart = layout_with('chartnode1' => node('CustomBlock', { 'blockId' => placed.id, 'version' => 1 }))
        stub_converse(write_layout(with_chart), done)

        expect(composer_for(run.reload).compose(resume: true).keys).to include 'chartnode1'
        expect(ContentBuilder::CustomBlock.all).to contain_exactly(placed)
        expect(ContentBuilder::CustomBlock.exists?(orphan.id)).to be false
      end

      it 'counts the rounds of earlier attempts against the cap' do
        interrupted_attempt(write_layout(text_layout))
        run.update!(checkpoint: run.reload.checkpoint.merge('rounds' => { 'compose' => described_class::MAX_ROUNDS }))
        stub_converse(done)
        composer = composer_for(run)

        expect(composer.compose(resume: true)).to eq text_layout
        expect(composer.stopped_because).to eq 'round_cap'
        expect(sent_messages).to be_empty
      end

      it 'counts the seconds of earlier attempts against the clock' do
        interrupted_attempt(write_layout(text_layout))
        run.update!(checkpoint: run.reload.checkpoint.merge('seconds' => described_class::MAX_TURN_SECONDS))
        stub_converse(done)
        composer = composer_for(run)

        expect(composer.compose(resume: true)).to eq text_layout
        expect(composer.stopped_because).to eq 'timeout'
        expect(sent_messages).to be_empty
      end

      it 'counts what earlier attempts cost, as far as their last checkpoint' do
        interrupted_attempt(write_layout(text_layout))
        expect(run.reload.checkpoint['usage']).to include('input_tokens' => 100)
        stub_converse(done)
        composer = composer_for(run)

        composer.compose(resume: true)

        expect(composer.usage).to include('input_tokens' => 200, 'output_tokens' => 40)
      end

      it 'honours a stop that was asked for while the run waited' do
        interrupted_attempt(write_layout(text_layout))
        run.update!(cancel_requested_at: Time.current)
        stub_converse(done)
        composer = composer_for(run)

        expect(composer.compose(resume: true)).to eq text_layout
        expect(composer.stopped_because).to eq 'cancelled'
        expect(sent_messages).to be_empty
      end

      it 'comes back into the review without rendering again, on the review conversation only' do
        stub_render(checks: [{ 'id' => 'no_overflow', 'ok' => false, 'message' => 'Too wide.' }])
        checking = { layout_record: report.layout, author: create(:admin) }
        interrupted_attempt(write_layout(text_layout), done, composer: composer_for(run, **checking))
        expect(run.reload.checkpoint).to include('phase' => 'review', 'review_from' => be_present)
        stub_converse(done('That is as good as it gets.'))
        composer = composer_for(run, **checking)

        expect(composer.compose(resume: true)).to eq text_layout

        expect(composer.stopped_because).to eq 'done'
        expect(renderer).to have_received(:render).once
        resumed = sent_messages.sole
        expect(resumed.pluck(:role)).to eq %w[user]
        expect(texts_of(resumed.first)).to include('I rendered the report', 'was interrupted', '5 rounds left')
        expect(texts_of(resumed.first)).not_to include 'Generate the report.'
      end
    end

    describe 'a tool that breaks on our side' do
      it 'is reported to the model rather than ending the run' do
        allow(ContentBuilder::Craftjs::Query).to receive(:subtree_ids).and_raise(NoMethodError, 'boom')
        allow(ErrorReporter).to receive(:report)
        stub_render
        stub_converse(
          write_layout(text_layout), tool_call('check', { 'node_id' => 'textnode01' }, id: 'tu_2'), done
        )

        expect(checking_composer.compose).to eq text_layout
        expect(tool_results.last[:status]).to eq 'error'
        expect(tool_results.last[:content].first[:text]).to include 'failed on our side'
        expect(ErrorReporter).to have_received(:report).with(kind_of(NoMethodError), extra: { tool: 'check' })
      end
    end

    describe 'read_docs' do
      it 'reads the notes on a topic' do
        stub_converse(tool_call('read_docs', { 'topic' => 'recharts' }), write_layout(text_layout, id: 'tu_2'), done)

        composer.compose

        expect(tool_results.first[:status]).to eq 'success'
        expect(tool_results.first[:content].first[:text]).to include 'ResponsiveContainer'
      end

      it 'lists the topics when asked for one that does not exist' do
        stub_converse(tool_call('read_docs', { 'topic' => 'magic' }), write_layout(text_layout, id: 'tu_2'), done)

        composer.compose

        expect(tool_results.first[:status]).to eq 'error'
        expect(tool_results.first[:content].first[:text]).to include 'config, layout, queries, recharts'
      end
    end

    describe '#revise' do
      let(:history) do
        [
          { role: 'user', content: [{ text: 'Generate the report.' }] },
          { role: 'assistant', content: [{ text: 'Wrote the report.' }] }
        ]
      end

      # A patch replaces a node whole, so a text the turn rewrote comes back in one
      # language. Every other text already has its languages, and an admin may have
      # corrected one of them, so the turn must not touch them.
      it 'translates the nodes it patched and leaves the rest of the report alone' do
        allow(translator).to receive(:call) do |texts|
          texts.transform_values { |text| { 'en' => text, 'nl-NL' => "NL #{text}" } }
        end
        standing = layout_with(
          'textnode01' => node('TextMultiloc', { 'text' => { 'en' => 'Old.', 'nl-NL' => 'By hand.' } }),
          'textnode02' => node('TextMultiloc', { 'text' => { 'en' => 'Old too.', 'nl-NL' => 'Also by hand.' } })
        )
        patch = { 'textnode01' => node('TextMultiloc', { 'text' => { 'en' => 'New.' } }) }
        stub_converse(tool_call('patch_layout', { 'nodes' => patch }), done('Done.'))

        layout = composer.revise(current_layout: standing, instruction: 'shorter', history: history)[:layout]

        expect(layout.dig('textnode01', 'props', 'text')).to eq('en' => 'New.', 'nl-NL' => 'NL New.')
        expect(layout.dig('textnode02', 'props', 'text')).to eq('en' => 'Old too.', 'nl-NL' => 'Also by hand.')
      end

      it 'lets the admin add words of their own, and keep the quotes the report already has' do
        standing = layout_with(
          'textnode01' => node('TextMultiloc', { 'text' => { 'en' => '<p>“A line the report held before this turn.”</p>' } })
        )
        patch = {
          'textnode01' => node('TextMultiloc', { 'text' => { 'en' => <<~HTML } })
            <p>“A line the report held before this turn.”</p>
            <p>“We thank everyone who took the time to answer.”</p>
          HTML
        }
        stub_converse(tool_call('patch_layout', { 'nodes' => patch }), done('Added.'))

        result = composer.revise(
          current_layout: standing, history: history,
          instruction: 'Add this from the mayor: "We thank everyone who took the time to answer."'
        )

        expect(result[:layout].dig('textnode01', 'props', 'text', 'en')).to include 'We thank everyone'
      end

      it 'continues the conversation it was given, with the report and the request in the new turn' do
        stub_converse(done('It shows weekly participants.'))

        result = composer.revise(current_layout: text_layout, instruction: 'what does chart 1 show?', history: history)

        expect(result).to eq(layout: nil, reply: 'It shows weekly participants.')
        sent = sent_messages.first
        expect(sent.first(2)).to eq history
        expect(sent.last[:role]).to eq 'user'
        expect(sent.last[:content].first[:text]).to include 'what does chart 1 show?'
        expect(sent.last[:content].first[:text]).to include 'textnode01'
        expect(sent.last[:content].first[:text]).not_to include 'Project context'
        expect(sent.last[:content].first[:text]).to include "Today: #{AppConfiguration.timezone.today.iso8601}."
        expect(sent.last[:content].first[:text]).to include 'use exactly that colour in every chart'
      end

      it 'introduces the project when there is no conversation to continue' do
        stub_converse(done('Sure.'))

        composer.revise(current_layout: text_layout, instruction: 'hello', history: [])

        expect(sent_messages.first.last[:content].first[:text]).to include project.title_multiloc['en']
      end

      it 'writes only what this turn added to the conversation: the history is already there' do
        stub_converse(done('Sure.'))
        run = create(:report_run, report: create(:report, project: project), kind: 'revision', stopped_because: nil)
        composer = described_class.new(project, locale: 'en', client: client, run_record: run)

        composer.revise(current_layout: text_layout, instruction: 'hello', history: history)

        expect(composer.transcript.size).to eq 4
        expect(run.messages.map(&:role)).to eq %w[user assistant]
        expect(run.messages.first.content).to include 'hello'
      end

      it 'says the turn finished' do
        stub_converse(done('Sure.'))

        composer.revise(current_layout: text_layout, instruction: 'hello', history: history)

        expect(composer.stopped_because).to eq 'done'
      end

      # A copy of a report places the same block ids, because Layout#duplicate! keeps
      # them. So a chart this report has stopped placing may be the one a copy still
      # shows, and destroying it would leave that copy with a hole nothing can fill.
      it 'leaves a chart an earlier run wrote alone, even once the report stops placing it' do
        report = create(:report, project: project)
        # Both runs of this report share its conversation, which is how a run finds the
        # charts the ones before it wrote.
        earlier_run = create(:report_run, report: report)
        shared = create(:custom_block)
        create(:custom_block_version, custom_block: shared, run_id: earlier_run.id)
        run = create(:report_run, report: report, stopped_because: nil)
        composer = described_class.new(project, locale: 'en', client: client, run_record: run)
        # The turn patches the report into a layout that does not place the chart.
        stub_converse(write_layout(text_layout), done('Removed it.'))

        composer.revise(current_layout: text_layout, instruction: 'drop the chart', history: [])

        expect(ContentBuilder::CustomBlock.exists?(shared.id)).to be true
      end
    end

    describe 'get_layout' do
      it 'says the report is empty before anything is written' do
        stub_converse(tool_call('get_layout', {}), write_layout(text_layout), done)

        composer.compose

        expect(tool_results.first[:content].first[:text]).to include 'empty'
      end

      it 'shows the nodes once there are some' do
        stub_converse(
          write_layout(text_layout),
          tool_call('get_layout', {}, id: 'tu_2'),
          done
        )

        composer.compose

        expect(tool_results.last[:content].first[:text]).to include text_layout.keys.last
      end
    end

    describe 'patch_layout' do
      def texts_patch(html)
        layout_with('textnode01' => node('TextMultiloc', { 'text' => { 'en' => "<h2>The project</h2>#{html}" } }))
      end

      it 'reads nodes sent as the JSON text of the object' do
        stub_converse(tool_call('patch_layout', { 'nodes' => text_layout.to_json }), done)

        expect(composer.compose).to eq text_layout
      end

      it 'refuses nodes that are no object, and says so' do
        stub_converse(
          tool_call('patch_layout', { 'nodes' => 'the summary, shorter' }), write_layout(text_layout, id: 'tu_2'), done
        )

        composer.compose

        expect(tool_results.first[:content].first[:text]).to include 'not valid JSON'
      end

      it 'refuses a quote that is not in the project word for word, and keeps nothing of the patch' do
        create(:idea, project: project, body_multiloc: { 'en' => 'The courts at Lakeridge are rarely busy.' })
        invented = texts_patch('<p>“The courts at Lakeridge are always completely full”</p>')
        stub_converse(write_layout(invented), write_layout(text_layout, id: 'tu_2'), done)

        expect(composer.compose).to eq text_layout
        expect(tool_results.first[:status]).to eq 'error'
        expect(tool_results.first[:content].first[:text])
          .to include('Nothing was changed', 'The courts at Lakeridge are always completely full')
      end

      it 'takes a quote that is in the project' do
        create(:idea, project: project, body_multiloc: { 'en' => 'The courts at Lakeridge are rarely busy.' })
        quoted = texts_patch('<p>“The courts at Lakeridge are rarely busy.”</p>')
        stub_converse(write_layout(quoted), done)

        expect(composer.compose).to eq quoted
      end

      it 'names the figures it wrote without having seen them, and still takes the patch' do
        figures = texts_patch('<p>In all 1,472 votes were cast, by 66% of visitors.</p>')
        stub_converse(write_layout(figures), done)

        expect(composer.compose).to eq figures
        expect(tool_results.first[:status]).to eq 'success'
        expect(tool_results.first[:content].first[:text]).to include('in no query result', '1,472, 66%')
      end

      it 'names a column name that reached the prose' do
        stub_converse(write_layout(texts_patch('<p>Voters are counted from online_voters_count.</p>')), done)

        composer.compose

        expect(tool_results.first[:content].first[:text])
          .to include('names from the data model: online_voters_count')
      end

      it 'hands back the sentences that claim a share or a cause in words' do
        loose = texts_patch('<p>Most respondents visit weekly. The peak reflects an on-site session.</p>')
        stub_converse(write_layout(loose), done)

        composer.compose

        expect(tool_results.first[:content].first[:text]).to include(
          "state a quantity in words:\n- Most respondents visit weekly.",
          "came about:\n- The peak reflects an on-site session."
        )
      end

      it 'says nothing about a figure a query returned' do
        stub_converse(
          tool_call('run_reporting_sql_query', { 'query' => 'SELECT 1472 AS votes, 66.3 AS share' }),
          write_layout(texts_patch('<p>In all 1,472 votes were cast, by 66% of visitors.</p>')),
          done
        )

        composer.compose

        expect(tool_results.last[:content].first[:text]).not_to include 'in no query result'
      end

      it 'refuses a chart node pointing at a block that was never authored' do
        chart_layout = layout_with(
          'chartnode1' => node('CustomBlock', { 'blockId' => SecureRandom.uuid, 'version' => 1 })
        )
        stub_converse(write_layout(chart_layout), write_layout(text_layout, id: 'tu_2'), done)

        expect(composer.compose).to eq text_layout
        expect(tool_results.first[:status]).to eq 'error'
      end

      it 'refuses a chart node pointing at a version that was never written' do
        allow(client).to receive(:converse) do |args|
          sent_messages << args[:messages].deep_dup
          case sent_messages.size
          when 1 then tool_call('author_chart_block', authored)
          when 2
            block_id = ContentBuilder::CustomBlock.last.id
            write_layout(
              layout_with('chartnode1' => node('CustomBlock', { 'blockId' => block_id, 'version' => 7 }))
            )
          when 3 then write_layout(text_layout, id: 'tu_3')
          else done
          end
        end

        composer.compose

        expect(tool_results.map { |result| result[:content].first[:text] })
          .to include a_string_including('version 7, which does not exist (the latest is 1)')
      end

      it 'accepts a chart node pointing at a block authored in this run' do
        allow(client).to receive(:converse) do |args|
          sent_messages << args[:messages].deep_dup
          case sent_messages.size
          when 1 then tool_call('author_chart_block', authored)
          when 2
            block_id = ContentBuilder::CustomBlock.last.id
            write_layout(
              layout_with('chartnode1' => node('CustomBlock', { 'blockId' => block_id, 'version' => 1 }))
            )
          else done
          end
        end

        result = composer.compose

        expect(result['chartnode1']['props']['blockId'])
          .to eq ContentBuilder::CustomBlock.last.id
      end
    end

    it 'tells the model to use the tools when it replies with text only' do
      stub_converse(
        respond_with([content_block_class.new('What would you like?', nil)], 'end_turn'),
        write_layout(text_layout),
        done
      )

      expect(composer.compose).to eq text_layout
      nudges = sent_messages.flatten.flat_map { |m| m[:content] || [] }.filter_map { |c| c[:text] }
      expect(nudges).to include a_string_including('Do not reply with text')
    end

    it 'gives up rather than looping forever on a layout that never validates' do
      stub_converse(write_layout({ 'ROOT' => 'not a node' }), done)

      expect { composer.compose }.to raise_error(described_class::ComposeError)
      expect(client).to have_received(:converse).exactly(described_class::MAX_ROUNDS).times
    end
  end

  # A retry re-sends the whole transcript, and a hung turn takes up to the read timeout.
  # Over HTTP, because the SDK leaves its retries out of a client with stubbed responses.
  describe 'the Bedrock client it builds' do
    it 'makes one attempt per call, also on errors the SDK would retry' do
      allow(Aws::BedrockRuntime::Client).to receive(:new).and_wrap_original do |original, **options|
        original.call(**options, credentials: Aws::Credentials.new('key', 'secret'))
      end
      allow(Kernel).to receive(:sleep)
      stub_request(:post, %r{\Ahttps://bedrock-runtime\.[^/]+/model/model/converse\z}).to_return(status: 503)

      expect { described_class.new(project, locale: 'en').send(:client).converse(model_id: 'model', messages: []) }
        .to raise_error(Aws::BedrockRuntime::Errors::ServiceError)
      expect(a_request(:post, %r{/model/model/converse})).to have_been_made.once
    end
  end
end
