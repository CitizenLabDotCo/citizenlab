# frozen_string_literal: true

require 'rails_helper'

RSpec.describe DecidimImporter::Extractors::BlogPostAttachmentsExtractor do
  let(:ref_map) { DecidimImporter::RefMap.new }
  let(:mapper) { DecidimImporter::LocaleMapper.new }
  let(:project) { DecidimImporter::Record.new('project', { 'title_multiloc' => { 'fr-FR' => 'Espaces verts' } }) }
  let(:layout_service) { ContentBuilder::CustomPageLayoutService }

  # The post's page and layout, as BlogPostsExtractor registers them.
  let!(:page) do
    ref_map.register('decidim--process--2', project)
    posts = DecidimImporter::Extractors::BlogPostsExtractor.new(
      [{ 'uid' => 'decidim--blogs--post--1', 'title' => '{"fr":"Toit"}', 'body' => '{"fr":"<p>Texte</p>"}',
         'published_at' => '2022-07-06 16:32:12 +0200', 'decidim_participatory_process' => 'decidim--process--2' }],
      ref_map, locale_mapper: mapper, primary_locale: 'fr-FR'
    )
    posts.run.first
  end

  def extract(rows)
    described_class.new(rows, ref_map, locale_mapper: mapper, primary_locale: 'fr-FR')
  end

  def row(overrides = {})
    {
      'uid' => 'decidim--attachment--700', 'title' => '{"fr":"Plan"}', 'description' => '{"fr":"Le plan"}',
      'weight' => '0', 'file' => 'http://example.org/files/redirect/plan.pdf',
      'attached_to' => 'decidim--blogs--post--1'
    }.merge(overrides)
  end

  it 'builds a file in the page’s project, attached to the page and shown after the text in its layout' do
    extractor = extract([row, row('uid' => 'decidim--attachment--701', 'title' => '{"fr":"Annexe"}')])
    files = extractor.run

    expect(files.map { |f| f.attributes['name'] }).to eq(['Plan.pdf', 'Annexe.pdf'])
    files_project = ref_map.fetch('decidim--attachment--700-files-project')
    expect(files_project.attributes['project_ref']).to be(project.attributes)
    attachment = ref_map.fetch('decidim--attachment--700-file-attachment')
    expect(attachment.attributes['attachable_ref']).to be(page.attributes)

    craftjs = ref_map.fetch('decidim--blogs--post--1-layout').attributes['craftjs_json']
    node_ids = files.map { |f| "#{layout_service::FILE_ID_PREFIX}#{f.attributes['id']}" }
    expect(craftjs[layout_service::BODY_ID]['nodes'])
      .to eq([layout_service::TITLE_ID, layout_service::TOP_INFO_ID, *node_ids])
    expect(craftjs[node_ids.first]).to eq(
      ContentBuilder::Craftjs::Nodes.file_attachment(files.first.attributes['id'], layout_service::BODY_ID)
    )
    expect([extractor.attached_files, extractor.pages_with_files]).to eq([2, 1])
  end

  it 'skips an attachment whose post was not imported' do
    extractor = extract([row('attached_to' => 'decidim--blogs--post--999')])

    expect(extractor.run).to be_empty
    expect(extractor.skipped.first).to include(uid: 'decidim--attachment--700', reason: 'attached-to post not imported')
    expect(extractor.attached_files).to eq(0)
  end
end
