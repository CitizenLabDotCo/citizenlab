# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Files::GeneratePreviewJob do
  describe 'when the preview is deleted before the job runs' do
    it 'drops the job without raising' do
      preview = create(:file, name: 'david.docx').create_preview!
      serialized_job = described_class.new(preview).serialize
      preview.destroy!

      expect { ActiveJob::Base.execute(serialized_job) }.not_to raise_error
    end

    it 'does not drop the job when loading the preview fails for another reason' do
      preview = create(:file, name: 'david.docx').create_preview!
      serialized_job = described_class.new(preview).serialize
      allow(GlobalID::Locator).to receive(:locate).and_raise(ActiveRecord::ConnectionNotEstablished)

      expect { ActiveJob::Base.execute(serialized_job) }
        .to raise_error(ActiveJob::DeserializationError)
    end
  end

  describe 'when the preview exists' do
    it 'generates the preview content' do
      preview = create(:file, name: 'david.docx').create_preview!
      service = instance_double(Files::PreviewService, generate_preview_content: true)
      allow(Files::PreviewService).to receive(:new).and_return(service)

      ActiveJob::Base.execute(described_class.new(preview).serialize)

      expect(service).to have_received(:generate_preview_content).with(preview)
    end
  end
end
