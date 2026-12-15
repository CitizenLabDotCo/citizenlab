# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::QuestionFileCheck do
  using RSpec::Parameterized::TableSyntax

  subject(:check) { described_class.new(file) }

  # As uploaded: the browser names the file and says its type.
  def uploaded(fixture, name: fixture, declared_type: 'application/pdf')
    content = Base64.strict_encode64(Rails.root.join('spec/fixtures', fixture).binread)
    Files::File.new(uploader: create(:user)).tap do |file|
      file.content_by_content = { content: "data:#{declared_type};base64,#{content}", name: }
    end
  end

  # Without a name, the file is uploaded with the name of the fixture.
  where(:fixture, :name, :content_type) do
    'minimal_pdf.pdf' | nil          | 'application/pdf'
    'david.docx'      | nil          | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    'david.xls'       | nil          | 'application/vnd.ms-excel'
    'david.xlsx'      | nil          | 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    'david.ppt'       | nil          | 'application/vnd.ms-powerpoint'
    'notes.txt'       | nil          | 'text/plain'
    'notes.md'        | nil          | 'text/markdown'
    'notes.csv'       | nil          | 'text/csv'
    'logo.png'        | nil          | 'image/png'
    # The bytes win over the name.
    'david.docx'      | 'report.pdf' | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  end

  with_them do
    let(:file) { uploaded(fixture, name: name || fixture) }

    it 'reads the type from the bytes and lets the file go' do
      expect(check.error).to be_nil
      expect(check.content_type).to eq content_type
    end
  end

  where(:fixture, :name) do
    'keylogger.exe'   | 'report.pdf'
    'keylogger.exe'   | 'notes.txt'
    'minimal_mp3.mp3' | 'notes.txt'
    'robot.tiff'      | 'robot.tif'
    'icon_with_script.svg' | 'icon.svg'
  end

  with_them do
    let(:file) { uploaded(fixture, name:) }

    it 'refuses a type the LLMs do not read, whatever its name' do
      expect(check.error).to eq :unsupported_file_type
      expect(check.content_type).to be_nil
    end
  end

  context 'when a file named as text holds binary' do
    let(:file) do
      Files::File.new(uploader: create(:user)).tap do |file|
        file.content_by_content = { content: "data:text/plain;base64,#{Base64.strict_encode64("a\x00b")}", name: 'notes.txt' }
      end
    end

    it { expect(check.error).to eq :unsupported_file_type }
  end

  context 'when the file is larger than 20 MB' do
    let(:file) { uploaded('minimal_pdf.pdf') }

    before { allow(file.content).to receive(:size).and_return(20.megabytes + 1) }

    it { expect(check.error).to eq :file_too_large }
  end

  context 'when nothing was uploaded' do
    let(:file) { Files::File.new(name: 'empty.pdf') }

    it { expect(check.error).to eq :unsupported_file_type }
  end
end
