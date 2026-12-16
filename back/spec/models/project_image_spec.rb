# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ProjectImage do
  subject { create(:project_image) }

  it_behaves_like 'a plain text multiloc', factory: :project_image, attribute: :alt_text_multiloc

  describe 'Default factory' do
    it 'is valid' do
      expect(build(:project_image)).to be_valid
    end
  end

  it { is_expected.to belong_to(:project) }
  it { is_expected.to validate_presence_of(:project) }
  it { is_expected.not_to validate_presence_of(:ordering) }
  it { is_expected.to validate_numericality_of(:ordering) }

  describe 'creating an image' do
    let(:project) { create(:project) }
    let!(:current_image) { create(:project_image, project: project) }

    it "replaces the project's other images" do
      new_image = create(:project_image, project: project)

      expect(project.project_images.reload).to eq [new_image]
    end

    it "leaves other projects' images alone" do
      other_image = create(:project_image)
      create(:project_image, project: project)

      expect(described_class.where(id: other_image.id)).to exist
    end

    it 'keeps the current image when the new one is invalid' do
      build(:project_image, project: project, image: nil).save

      expect(project.project_images.reload).to eq [current_image]
    end

    it 'keeps the current image and its file when the save fails after the others were removed' do
      file_path = current_image.image.file.path
      new_image = build(:project_image, project: project)
      allow(new_image).to receive(:store_image!).and_raise('upload failed')

      expect { new_image.save }.to raise_error('upload failed')
      expect(project.project_images.reload).to eq [current_image]
      expect(File).to exist(file_path)
    end

    it 'cannot add a second image past the callbacks' do
      other_image = create(:project_image)

      expect { other_image.update_columns(project_id: project.id) }.to raise_error(ActiveRecord::RecordNotUnique)
    end
  end

  describe 'image presence' do
    it 'is invalid without an image' do
      project_image = build(:project_image, image: nil)

      expect(project_image).to be_invalid
      expect(project_image.errors.details[:image]).to include(error: :blank)
    end

    it 'is valid without an image when the presence check is skipped' do
      project_image = build(:project_image, image: nil)
      project_image.skip_image_presence = true

      expect(project_image).to be_valid
    end

    it 'is invalid when its image is removed' do
      project_image = create(:project_image)
      # Remove the image by calling the remove_image! method, which is provided by CarrierWave
      project_image.remove_image!

      expect(project_image).to be_invalid
    end
  end
end
