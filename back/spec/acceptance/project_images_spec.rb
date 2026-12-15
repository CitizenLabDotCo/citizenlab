# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'ProjectImage' do
  explanation 'A project has one card image. Adding an image replaces the current one.'

  before do
    header 'Content-Type', 'application/json'
    admin_header_token
    @project = create(:project)
    create(:project_image, project: @project)
  end

  get 'web_api/v1/projects/:project_id/images' do
    let(:project_id) { @project.id }

    example_request 'List the image of a project' do
      assert_status 200
      json_response = json_parse(response_body)
      expect(json_response[:data].size).to eq 1
    end
  end

  get 'web_api/v1/projects/:project_id/images/:image_id' do
    let(:project_id) { @project.id }
    let(:image_id) { ProjectImage.first.id }

    example_request 'Get one image of a project' do
      assert_status 200
      json_response = json_parse(response_body)
      expect(json_response.dig(:data, :attributes, :versions).keys).to match %i[large]
    end
  end

  post 'web_api/v1/projects/:project_id/images' do
    with_options scope: :image do
      parameter :image, 'The base64 encoded image', required: true
      parameter :ordering, 'An integer that is used to order the images within a project', required: false
      parameter :alt_text_multiloc, 'The alt text in multiple locales', required: false
    end
    ValidationErrorHelper.new.error_fields(self, ProjectImage)
    let(:project_id) { @project.id }
    let(:image) { png_image_as_base64 'image13.jpg' }
    let(:ordering) { 1 }
    let(:alt_text_multiloc) { { 'en' => 'A cute puppy' } }

    example_request 'Add an image to a project' do
      assert_status 201
      json_response = json_parse(response_body)
      expect(json_response.dig(:data, :attributes, :versions).keys).to match %i[large]
      expect(json_response.dig(:data, :attributes, :ordering)).to eq(1)
      expect(json_response.dig(:data, :attributes, :alt_text_multiloc).stringify_keys).to match alt_text_multiloc
    end

    example 'Adding an image replaces the existing card image', document: false do
      do_request
      assert_status 201

      new_image_id = json_parse(response_body).dig(:data, :id)
      expect(@project.project_images.reload.pluck(:id)).to eq [new_image_id]
    end

    example 'Unauthorized (401) when not signed in', document: false do
      header 'Cookie', nil

      expect { do_request }.not_to change(ProjectImage, :count)
      assert_status 401
    end

    example 'Unauthorized (401) for a resident', document: false do
      resident_header_token

      expect { do_request }.not_to change(ProjectImage, :count)
      assert_status 401
    end

    describe do
      let(:ordering) { 'five' }
      let(:image) { nil }

      example_request '[error] Add an invalid image to a project' do
        assert_status 422
        json_response = json_parse response_body
        expect(json_response).to include_response_error(:ordering, 'not_a_number', value: 'five')
      end
    end

    describe do
      let(:image) { file_as_base64 'afvalkalender.pdf', 'application/pdf' }

      example_request '[error] Add an invalid image type to a project' do
        assert_status 422
        json_response = json_parse response_body
        expect(json_response).to include_response_error(:image, 'extension_whitelist_error')
      end
    end
  end

  patch 'web_api/v1/projects/:project_id/images/:image_id' do
    with_options scope: :image do
      parameter :image, 'The base64 encoded image'
      parameter :ordering, 'An integer that is used to order the images within a project'
      parameter :alt_text_multiloc, 'The updated alt text in multiple locales', required: false
    end

    ValidationErrorHelper.new.error_fields(self, ProjectImage)
    let(:project_id) { @project.id }
    let(:image_id) { ProjectImage.first.id }
    let(:image) { png_image_as_base64 'image14.jpg' }
    let(:ordering) { 2 }
    let(:alt_text_multiloc) { { 'en' => 'A cute puppy' } }

    example_request 'Edit an image for a project' do
      expect(response_status).to eq 200
      json_response = json_parse(response_body)
      expect(json_response.dig(:data, :attributes, :versions).keys).to match %i[large]
      expect(json_response.dig(:data, :attributes, :ordering)).to eq(2)
      expect(json_response.dig(:data, :attributes, :alt_text_multiloc).stringify_keys).to match alt_text_multiloc
    end

    example 'Unauthorized (401) when not signed in', document: false do
      header 'Cookie', nil

      expect { do_request }.not_to change { ProjectImage.find(image_id).ordering }
      assert_status 401
    end
  end

  delete 'web_api/v1/projects/:project_id/images/:image_id' do
    let(:project_id) { @project.id }
    let(:image_id) { ProjectImage.first.id }

    example_request 'Delete an image from a project' do
      expect(response_status).to eq 200
      expect { ProjectImage.find(image_id) }.to raise_error(ActiveRecord::RecordNotFound)
    end

    example 'Unauthorized (401) when not signed in', document: false do
      header 'Cookie', nil

      expect { do_request }.not_to change(ProjectImage, :count)
      assert_status 401
    end
  end
end
