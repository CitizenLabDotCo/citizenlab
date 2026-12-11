# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Phase question files' do
  explanation 'Files a manager uploads in the input manager, to send with their next question to AI ' \
              '(`file_ids` of `phases/:phase_id/questions`). They are kept out of the project\'s files and ' \
              'only the LLM reads them: no URL to a file is given out.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('ask_a_question')
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase_id) { project.phases.first.id }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }

  def data_uri(fixture, type: 'application/pdf')
    "data:#{type};base64,#{Base64.strict_encode64(Rails.root.join('spec/fixtures', fixture).binread)}"
  end

  post 'web_api/v1/phases/:phase_id/question_files' do
    with_options scope: :file do
      parameter :content, 'The file, as a base64 data URI', required: true
      parameter :name, 'The file name', required: true
    end

    let(:content) { data_uri('minimal_pdf.pdf') }
    let(:name) { 'plan.pdf' }

    example_request 'Upload a file to send with a question' do
      assert_status 201
      expect(response_data[:type]).to eq 'phase_question_file'
      expect(response_data[:attributes]).to eq(name: 'plan.pdf', size: 130, mime_type: 'application/pdf')

      file = Files::File.find(response_data[:id])
      expect(file).to have_attributes(uploader: moderator, projects: [], ai_processing_allowed: false, category: 'ai_question')
    end

    example 'Take the type from the bytes, not from the browser', document: false do
      do_request(file: { content: data_uri('notes.csv', type: 'application/vnd.ms-excel'), name: 'notes.csv' })

      assert_status 201
      expect(response_data.dig(:attributes, :mime_type)).to eq 'text/csv'
    end

    context 'when the file is not a type the LLM reads' do
      let(:content) { data_uri('minimal_mp3.mp3', type: 'text/plain') }
      let(:name) { 'notes.txt' }

      example_request '[error] Upload a file of another type', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :file, 0, :error)).to eq 'unsupported_file_type'
        expect(Files::File.count).to eq 0
      end
    end

    context 'when the file is larger than 20 MB' do
      before { stub_const('Analysis::QuestionFileCheck::MAX_SIZE', 100) }

      example_request '[error] Upload a file that is too large', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :file, 0, :error)).to eq 'file_too_large'
      end
    end

    context 'when the user does not manage the project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] Upload a file in a project the user does not manage', document: false do
        assert_status 401
        expect(Files::File.count).to eq 0
      end
    end
  end

  delete 'web_api/v1/phases/:phase_id/question_files/:id' do
    let(:file) { create(:global_file, category: 'ai_question', uploader: moderator) }
    let(:id) { file.id }

    example_request 'Remove a file before sending it' do
      assert_status 204
      expect(Files::File.exists?(file.id)).to be false
    end

    context 'when someone else uploaded the file' do
      let(:file) { create(:global_file, category: 'ai_question', uploader: create(:admin)) }

      example_request '[error] Remove a file of someone else', document: false do
        assert_status 404
        expect(Files::File.exists?(file.id)).to be true
      end
    end

    context 'when the file was sent' do
      before do
        create(:analysis_question, chat: create(:analysis_chat, phase: project.phases.first, user: moderator), attached_files: [file])
      end

      example_request '[error] Remove a file sent with a question', document: false do
        assert_status 404
      end
    end

    context 'when the file was not uploaded for a question' do
      let(:file) { create(:global_file, uploader: moderator) }

      example_request '[error] Remove another file of the user', document: false do
        assert_status 404
      end
    end

    context 'when the file is one of the project\'s files' do
      let(:file) { create(:file, uploader: moderator, projects: [project]) }

      example_request '[error] Remove a file of the project', document: false do
        assert_status 404
      end
    end
  end
end
