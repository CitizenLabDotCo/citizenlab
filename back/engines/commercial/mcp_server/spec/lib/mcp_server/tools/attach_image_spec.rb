# frozen_string_literal: true

require 'rails_helper'

describe McpServer::Tools::AttachImage do
  let(:current_user) { create(:super_admin) }
  let(:project) { create(:project, :draft) }
  let(:remote_url) { 'https://example.com/image.jpg' }
  let!(:fixture_path) { stub_remote_image_download(remote_url) }

  it 'attaches an image to a project' do
    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'project', resource_id: project.id, remote_url: remote_url },
      current_user:
    )

    expect(response).not_to be_error
    expect(project.reload.project_images.count).to eq(1)
    expect(project.project_images.first.image.file.read).to eq(fixture_path.binread)
  end

  it "replaces the project's current card image" do
    create(:project_image, project:)

    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'project', resource_id: project.id, remote_url: remote_url },
      current_user:
    )

    expect(response).not_to be_error
    expect(project.reload.project_images.count).to eq(1)
    expect(project.project_images.first.image.file.read).to eq(fixture_path.binread)
  end

  it 'attaches an image to an event' do
    event = create(:event, project: project)

    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'event', resource_id: event.id, remote_url: remote_url },
      current_user:
    )

    expect(response).not_to be_error
    expect(event.reload.event_images.count).to eq(1)
    expect(event.event_images.first.image.file.read).to eq(fixture_path.binread)
  end

  it 'attaches an image to an input (idea)' do
    idea = create(:idea, project: project)

    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'idea', resource_id: idea.id, remote_url: remote_url },
      current_user:
    )

    expect(response).not_to be_error
    expect(idea.reload.idea_images.count).to eq(1)
    expect(idea.idea_images.first.image.file.read).to eq(fixture_path.binread)
  end

  it 'attaches an image to a folder' do
    folder = create(:project_folder, admin_publication_attributes: { publication_status: 'draft' })

    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'folder', resource_id: folder.id, remote_url: remote_url, alt_text_multiloc: { 'en' => 'A pool' } },
      current_user:
    )

    expect(response).not_to be_error
    expect(folder.reload.images.count).to eq(1)
    expect(folder.images.first.image.file.read).to eq(fixture_path.binread)
    expect(folder.images.first.alt_text_multiloc).to eq('en' => 'A pool')
  end

  it 'refuses when the folder is published' do
    folder = create(:project_folder)

    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'folder', resource_id: folder.id, remote_url: remote_url },
      current_user:
    )

    expect(response).to be_unauthorized_project
    expect(folder.reload.images.count).to eq(0)
  end

  it 'ignores alt text for inputs, which have no alt-text field' do
    idea = create(:idea, project: project)

    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'idea', resource_id: idea.id, remote_url: remote_url, alt_text_multiloc: { 'en' => 'A tree' } },
      current_user:
    )

    expect(response).not_to be_error
    expect(idea.reload.idea_images.count).to eq(1)
  end

  it 'returns an error when the download fails, and keeps the current card image' do
    failing_url = 'https://example.com/missing.jpg'
    stub_failing_remote_download(failing_url)
    current_image = create(:project_image, project:)

    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'project', resource_id: project.id, remote_url: failing_url },
      current_user:
    )

    expect(response).to be_error
    expect(response.structured_content[:errors].pluck(:error)).to include(:carrierwave_download_error)
    expect(project.reload.project_images.pluck(:id)).to eq [current_image.id]
  end

  it 'refuses when the project is published' do
    published = create(:project, admin_publication_attributes: { publication_status: 'published' })

    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'project', resource_id: published.id, remote_url: remote_url },
      current_user:
    )

    expect(response).to be_unauthorized_project
    expect(published.reload.project_images.count).to eq(0)
  end

  it 'returns a not-found error when the resource is missing' do
    response = run_mcp_tool(
      described_class,
      params: { resource_type: 'project', resource_id: SecureRandom.uuid, remote_url: remote_url },
      current_user:
    )

    expect(response).to be_error
    expect(response.content.first[:text]).to include('Resource (project) not found')
  end
end
