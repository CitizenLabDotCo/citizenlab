# frozen_string_literal: true

require 'rails_helper'

describe ReportBuilder::Composition::Translator do
  subject(:translator) { described_class.new(locale: 'en', locales: %w[en nl-BE fr-FR], chat: chat) }

  let(:reply_class) { Struct.new(:content) }
  let(:answer) do
    {
      'nl-BE' => { 't0' => 'Elke bijdrage.' },
      'fr-FR' => { 't0' => 'Chaque contribution.' }
    }.to_json
  end
  let(:chat) do
    instance_double(RubyLLM::Chat).tap do |double|
      allow(double).to receive(:ask) { reply_class.new(answer) }
    end
  end

  it 'gives every text the locale it was written in, alongside the rest' do
    expect(translator.call('t0' => 'Every contribution.')).to eq(
      't0' => {
        'en' => 'Every contribution.',
        'nl-BE' => 'Elke bijdrage.',
        'fr-FR' => 'Chaque contribution.'
      }
    )
  end

  it 'reads an answer the model wrapped in a code fence' do
    allow(chat).to receive(:ask).and_return(reply_class.new("```json\n#{answer}\n```"))

    expect(translator.call('t0' => 'Every contribution.')).to include(
      't0' => hash_including('nl-BE' => 'Elke bijdrage.')
    )
  end

  # A reader who gets the language the run was written in has silently lost the
  # translation, so a tag that is nearly right still counts.
  it 'takes an answer the model tagged with the language rather than the locale' do
    allow(chat).to receive(:ask)
      .and_return(reply_class.new({ 'nl' => { 't0' => 'Elke bijdrage.' } }.to_json))

    expect(translator.call('t0' => 'Every contribution.'))
      .to eq('t0' => { 'en' => 'Every contribution.', 'nl-BE' => 'Elke bijdrage.' })
  end

  it 'ignores a locale the platform does not publish in' do
    allow(chat).to receive(:ask)
      .and_return(reply_class.new({ 'de-DE' => { 't0' => 'Jeder Beitrag.' } }.to_json))

    expect(translator.call('t0' => 'Every contribution.')).to eq('t0' => { 'en' => 'Every contribution.' })
  end

  # A composition takes minutes and costs real money; losing it to a translation that
  # did not come back would be the worse failure.
  it 'leaves the text as it was written when the model cannot be reached' do
    allow(chat).to receive(:ask).and_raise(StandardError, 'bedrock is down')
    allow(ErrorReporter).to receive(:report)

    expect(translator.call('t0' => 'Every contribution.')).to eq('t0' => { 'en' => 'Every contribution.' })
    # One per language, because each is asked for separately: which one failed is
    # the thing worth knowing when only one does.
    expect(ErrorReporter).to have_received(:report).twice
  end

  # One language per call, so a reply the model cut off costs that language and not
  # the report's whole translation.
  it 'keeps the languages that came back when one reply is unreadable' do
    allow(ErrorReporter).to receive(:report)
    allow(chat).to receive(:ask) do |prompt|
      reply_class.new(
        prompt.include?('nl-BE') ? '{"t0": "Elke bijdrage.' : '{"t0": "Chaque contribution."}'
      )
    end

    expect(translator.call('t0' => 'Every contribution.')).to eq(
      't0' => { 'en' => 'Every contribution.', 'fr-FR' => 'Chaque contribution.' }
    )
  end

  it 'asks once per language it has to end up with' do
    translator.call('t0' => 'Every contribution.')

    expect(chat).to have_received(:ask).twice
  end

  # A translation is paid model work with no other trace: without this, a text that
  # came back wrong or in the wrong language leaves nothing to read afterwards.
  describe 'given a recorder' do
    subject(:translator) do
      described_class.new(locale: 'en', locales: %w[en nl-BE], chat: chat, recorder: recorder)
    end

    let(:recorder) { instance_double(ReportBuilder::Composition::Recorder, record: nil) }

    it 'writes what it asked and what came back to the run' do
      translator.call('t0' => 'Every contribution.')

      expect(recorder).to have_received(:record)
        .with(hash_including(role: 'user'), any_args).once
      expect(recorder).to have_received(:record)
        .with(hash_including(role: 'assistant'), any_args).once
    end

    # The prompt carries every text in the report. Replaying it would send the whole
    # report back to the model as prose on the next turn.
    it 'keeps the exchange out of what the next turn replays' do
      translator.call('t0' => 'Every contribution.')

      expect(recorder).to have_received(:record).with(any_args, hash_including(replayed: false)).twice
      expect(recorder).not_to have_received(:record).with(any_args, hash_including(replayed: true))
    end

    it 'counts nothing when the provider reported nothing' do
      translator.call('t0' => 'Every contribution.')

      expect(translator.usage).to eq({})
    end

    it 'counts what the provider reported' do
      counted = Struct.new(:content, :input_tokens, :output_tokens)
      allow(chat).to receive(:ask).and_return(counted.new(answer, 120, 40))

      translator.call('t0' => 'Every contribution.')

      expect(translator.usage).to eq('input_tokens' => 120, 'output_tokens' => 40)
    end
  end

  # A translated quote is no longer what the participant wrote, and nothing on the
  # page would say so.
  it 'asks for quotes to be kept in the words they were written in' do
    translator.call('t0' => 'A resident wrote “too loud”.')

    expect(chat).to have_received(:ask).with(a_string_including('word for word', '(translation: ...)')).twice
  end

  it 'leaves out the texts that are blank' do
    expect(translator.call('t0' => '  ', 't1' => nil)).to eq({})
  end

  it 'asks for nothing when the platform publishes in one language' do
    single = described_class.new(locale: 'en', locales: ['en'], chat: chat)

    expect(single.call('t0' => 'Every contribution.')).to eq('t0' => { 'en' => 'Every contribution.' })
    expect(chat).not_to have_received(:ask)
  end
end
