# frozen_string_literal: true

require 'rails_helper'

RSpec.describe DecidimImporter::Extractors::ProposalCustomFieldsExtractor do
  let(:ref_map) { DecidimImporter::RefMap.new }
  let(:rows) do
    [
      row('decidim-proposal-1',
        public_fields: { 'fr' => [field('Quartier', 'Centre'), field('Âge', '42')],
                         'en' => [field('District', 'Centre'), field('Age', '42')] },
        private_fields: [field('Téléphone', '0600000000')]),
      row('decidim-proposal-2', public_fields: { 'fr' => [field('Quartier', 'Nord'), field('Âge', '')] })
    ]
  end
  let(:mapper) { DecidimImporter::LocaleMapper.new({ 'fr' => 'fr-FR', 'en' => 'en' }, fallback_locale: 'fr-FR') }
  let(:process_uid) { 'decidim-process-1' }
  let(:project) { DecidimImporter::Record.new('project', {}) }

  before do
    ref_map.register(process_uid, project)
    %w[decidim-proposal-1 decidim-proposal-2].each { |uid| ref_map.register(uid, DecidimImporter::Record.new('idea', {})) }
  end

  def extract(rows, private_fields: true)
    described_class.new(rows, ref_map, locale_mapper: mapper, primary_locale: 'fr-FR', private_fields: private_fields).run
  end

  def row(uid, public_fields: nil, private_fields: nil)
    { 'uid' => uid, 'decidim_participatory_process' => process_uid,
      'body_custom_fields' => public_fields&.to_json, 'private_body_custom_fields' => private_fields&.to_json }
  end

  def field(title, value) = { 'title' => title, 'value' => value }

  def fields = ref_map.records.select { |r| r.model_name == 'custom_field' }.map(&:attributes)
  def questions = fields.select { |f| f['input_type'] == 'multiline_text' }
  def answers = ref_map.records.select { |r| r.model_name == 'custom_field_answer' }.map(&:attributes)

  it 'adds an input form to the project, with the built-in ideation fields around the questions' do
    form = extract(rows).sole

    expect(form.attributes['participation_context_ref']).to be(project.attributes)
    expect(fields).to all(include('resource_ref' => form.attributes))
    expect(fields.pluck('code')).to include('title_multiloc', 'body_multiloc', 'topic_ids', 'location_description')
    expect(fields.pluck('ordering')).to eq((0...fields.size).to_a)
    expect(fields.last['key']).to eq('form_end')
  end

  it 'makes one question per field, public fields visible to all and private ones to moderators only' do
    extract(rows)

    expect(questions.map { |q| q.slice('title_multiloc', 'answers_visible_to', 'required') }).to eq([
      { 'title_multiloc' => { 'fr-FR' => 'Quartier', 'en' => 'District' }, 'answers_visible_to' => 'public', 'required' => false },
      { 'title_multiloc' => { 'fr-FR' => 'Âge', 'en' => 'Age' }, 'answers_visible_to' => 'public', 'required' => false },
      { 'title_multiloc' => { 'fr-FR' => 'Téléphone' }, 'answers_visible_to' => 'moderators', 'required' => false }
    ])
    expect(questions.pluck('key').uniq.size).to eq(3)
  end

  it 'gives each idea its non-blank answers in the main locale' do
    extract(rows)
    district, age, phone = questions
    idea1 = ref_map.fetch('decidim-proposal-1').attributes
    idea2 = ref_map.fetch('decidim-proposal-2').attributes

    expect(answers.map { |a| [a['answerable_ref'], a['custom_field_ref'], a['key'], a['value']] }).to contain_exactly(
      [idea1, district, district['key'], 'Centre'],
      [idea1, age, age['key'], '42'],
      [idea1, phone, phone['key'], '0600000000'],
      [idea2, district, district['key'], 'Nord']
    )
  end

  it 'leaves the private fields out when asked to' do
    extract(rows, private_fields: false)

    expect(questions.pluck('answers_visible_to')).to all(eq('public'))
    expect(answers.pluck('value')).not_to include('0600000000')
  end

  it 'adds no form for proposals without custom fields or a bundle without the columns' do
    without = [row('decidim-proposal-1', public_fields: { 'fr' => [] }, private_fields: []),
      { 'uid' => 'decidim-proposal-2', 'decidim_participatory_process' => process_uid }]

    expect(extract(without)).to be_empty
    expect(ref_map.records.map(&:model_name)).not_to include('custom_form', 'custom_field', 'custom_field_answer')
  end

  it 'makes a question per field when two fields share a label' do
    extract([row('decidim-proposal-1', public_fields: { 'fr' => [field('Commentaire', 'Un'), field('Commentaire', 'Deux')] })])

    expect(questions.size).to eq(2)
    expect(answers.pluck('value')).to eq(%w[Un Deux])
  end

  it 'skips proposals whose idea was not imported' do
    expect(extract([row('decidim-proposal-9', private_fields: [field('Téléphone', '06')])])).to be_empty
  end
end
