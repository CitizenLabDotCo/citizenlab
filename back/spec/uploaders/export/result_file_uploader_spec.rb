# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Export::ResultFileUploader do
  let(:uploader) { described_class.new(build_stubbed(:export_result_file), :content) }

  def tempfile_with_extension(extension)
    Tempfile.new(['export', extension]).tap do |file|
      file.write('content')
      file.rewind
    end
  end

  it 'accepts a PDF' do
    expect { uploader.cache!(tempfile_with_extension('.pdf')) }.not_to raise_error
  end

  it 'accepts a ZIP' do
    expect { uploader.cache!(tempfile_with_extension('.zip')) }.not_to raise_error
  end

  it 'rejects other file types' do
    expect { uploader.cache!(tempfile_with_extension('.xlsx')) }.to raise_error(CarrierWave::IntegrityError)
  end
end
