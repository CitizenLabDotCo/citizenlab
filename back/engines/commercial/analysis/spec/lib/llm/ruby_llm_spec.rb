# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::LLM::RubyLLM do
  let(:subclass) do
    Class.new(described_class) do
      def model
        'gpt-vocal'
      end
    end
  end
  let(:service) { subclass.new }
  let(:chat) { instance_double(RubyLLM::Chat) }

  before do
    allow(RubyLLM).to receive(:chat).with(model: 'gpt-vocal').and_return(chat)
    allow(chat).to receive(:ask).and_return(instance_double(RubyLLM::Message, content: 'answer'))
  end

  describe 'context_window' do
    it "is the model's own window when RubyLLM knows the model" do
      allow(chat).to receive(:model).and_return(instance_double(RubyLLM::Model::Info, context_window: 1_000_000))

      expect(service.context_window).to eq 1_000_000
    end

    it 'falls back to a known window for a model RubyLLM does not know, e.g. Claude on Bedrock' do
      allow(chat).to receive(:model).and_return(instance_double(RubyLLM::Model::Info, context_window: nil))

      expect(service.context_window).to eq described_class::FALLBACK_CONTEXT_WINDOW
      expect(service.usable_context_window).to be_positive
    end
  end

  describe 'chat' do
    context 'text files' do
      it 'passes a markdown file as a path, leaving the gem to inline it' do
        file = create(:global_file, name: 'notes.md')
        message = Analysis::LLM::Message.new('Summarize this transcript', file)

        expect(chat).to receive(:ask).with('Summarize this transcript', with: [a_string_ending_with('.md')])

        service.chat(message)
      end

      # The gem interpolates text files into a <file> block that is JSON-encoded as
      # UTF-8. So the tempfile must hold valid UTF-8, and hold the text the user
      # uploaded rather than a row of replacement characters.
      describe 'encodings' do
        using RSpec::Parameterized::TableSyntax

        where(:case_name, :fixture, :expected_texts) do
          'UTF-8'                   | 'notes.md'                 | ['# Interview transcript', 'The bike lanes stop halfway.']
          'CP1252'                  | 'notes_latin1.md'          | ['Entretien réalisé à Gand', 'la fréquence des bus']
          'UTF-8 with CP1252 bytes' | 'notes_mixed_encodings.md' | ['# Compte rendu — réunion', 'Le coût estimé est de 12’000 €.']
        end

        with_them do
          it 'writes the text to the tempfile as UTF-8' do
            file = create(:global_file, name: fixture)
            message = Analysis::LLM::Message.new('Summarize this transcript', file)
            content = nil

            # Nothing holds the tempfile once `chat` returns, so the GC may delete it. Read it during `ask`.
            allow(chat).to receive(:ask) do |_text, with:|
              content = File.read(with.first)
              instance_double(RubyLLM::Message, content: 'answer')
            end

            service.chat(message)

            expect(content).to be_valid_encoding
            expected_texts.each { |text| expect(content).to include(text) }
          end
        end
      end
    end

    context 'non-text files' do
      it 'passes a tempfile path for a PDF' do
        file = create(:global_file)
        message = Analysis::LLM::Message.new('Summarize this document', file)

        expect(chat).to receive(:ask).with('Summarize this document', with: [a_string_ending_with('.pdf')])

        service.chat(message)
      end

      it 'keeps the tempfiles readable until the gem has read them, even if GC runs first' do
        # Ruby's GC is conservative and may leave an unreferenced tempfile alive, so this
        # test does not catch a regression every time. Several files make a miss less likely.
        files = create_list(:global_file, 5)
        message = Analysis::LLM::Message.new('Summarize these documents', *files)
        sent_contents = nil

        # The gem only reads the paths once `ask` is running.
        allow(chat).to receive(:ask) do |_text, with:|
          3.times { GC.start }
          sent_contents = with.map { |source| RubyLLM::Attachment.new(source).content }
          instance_double(RubyLLM::Message, content: 'answer')
        end

        service.chat(message)

        pdf = Rails.root.join('spec/fixtures/minimal_pdf.pdf').binread
        expect(sent_contents).to eq([pdf] * 5)
      end

      it 'raises UnsupportedAttachmentError when no preview exists' do
        file = build(:global_file, name: 'data.xlsx', mime_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        message = Analysis::LLM::Message.new('Summarize', file)

        expect { service.chat(message) }
          .to raise_error(Analysis::LLM::UnsupportedAttachmentError, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      end

      it 'deletes the tempfiles already written when a later file cannot be attached' do
        pdf = create(:global_file)
        xlsx = build(:global_file, name: 'data.xlsx', mime_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        message = Analysis::LLM::Message.new('Summarize', pdf, xlsx)

        # Set up after the factories, so only the tempfiles written by `chat` are recorded.
        tempfiles = []
        allow(Tempfile).to receive(:new).and_wrap_original do |original, *args, **kwargs|
          original.call(*args, **kwargs).tap do |tempfile|
            allow(tempfile).to receive(:close!).and_call_original
            tempfiles << tempfile
          end
        end

        expect { service.chat(message) }.to raise_error(Analysis::LLM::UnsupportedAttachmentError)
        expect(tempfiles.size).to eq(1)
        expect(tempfiles.first).to have_received(:close!)
      end
    end

    context 'mixed files' do
      it 'keeps text, image and preview tempfiles readable, in order, until the gem has read them' do
        docx = create(:global_file, name: 'david.docx')
        create(:file_preview, file: docx, status: 'completed')
        message = Analysis::LLM::Message.new(
          'Summarize these files',
          create(:global_file, name: 'notes.md'),
          create(:global_file, name: 'robot.jpg'),
          docx
        )
        sent_contents = nil

        allow(chat).to receive(:ask) do |_text, with:|
          3.times { GC.start }
          sent_contents = with.map { |path| File.binread(path) }
          instance_double(RubyLLM::Message, content: 'answer')
        end

        service.chat(message)

        # A docx is sent as its PDF preview.
        expected_contents = %w[notes.md robot.jpg minimal_pdf.pdf].map do |name|
          Rails.root.join('spec/fixtures', name).binread
        end
        expect(sent_contents).to eq(expected_contents)
      end
    end
  end

  describe 'chat_async' do
    it 'yields the text of the chunks, skipping the reasoning ones' do
      chunks = ['', nil, nil, 'Les', ' ', 'habitants']
        .map { |content| instance_double(RubyLLM::Chunk, content:) }

      allow(chat).to receive(:ask) { |_prompt, &on_chunk| chunks.each(&on_chunk) }

      yielded = []
      service.chat_async('Hello?') { |text| yielded << text }

      expect(yielded).to eq(['', 'Les', ' ', 'habitants'])
    end
  end

  describe 'chat_params' do
    context 'when the model defines chat params' do
      let(:subclass) do
        Class.new(described_class) do
          def model
            'gpt-vocal'
          end

          def chat_params
            { reasoning_effort: 'low' }
          end
        end
      end

      it 'sends them with the chat' do
        expect(chat).to receive(:with_params).with(reasoning_effort: 'low').and_return(chat)

        service.chat('Hello?')
      end

      it 'sends them with the streamed chat' do
        expect(chat).to receive(:with_params).with(reasoning_effort: 'low').and_return(chat)

        service.chat_async('Hello?') { nil }
      end
    end

    it 'sends no params when the model defines none' do
      expect(chat).not_to receive(:with_params)

      service.chat('Hello?')
    end
  end

  describe '.configured?' do
    using RSpec::Parameterized::TableSyntax

    where(:api_key, :configured) do
      'key' | true
      nil   | false
      ''    | false
    end

    with_them do
      it 'checks that every setting the provider requires is present' do
        key = api_key
        model_class = Class.new(described_class) do
          define_method(:chat_options) { { provider: 'mistral' } }
          define_method(:chat_context) { RubyLLM.context { |config| config.mistral_api_key = key } }
        end

        expect(model_class.configured?).to eq configured
      end
    end
  end
end
