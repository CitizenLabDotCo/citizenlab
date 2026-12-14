# frozen_string_literal: true

require 'rails_helper'

describe Export::Xlsx::InputsGenerator do
  describe '#generate_for_input' do
    let(:proposal) { create(:proposal) }
    let(:public_tag) { create(:input_topic, project: proposal.project, title_multiloc: { 'en' => 'Parking' }) }
    let(:internal_tag) { create(:input_topic, project: proposal.project, title_multiloc: { 'en' => 'Hot topic' }, internal: true) }

    before { proposal.input_topics = [public_tag, internal_tag] }

    it 'keeps the public tags and leaves out the internal ones' do
      xlsx = described_class.new.generate_for_input(Idea.find(proposal.id))

      values = RubyXL::Parser.parse_buffer(xlsx).worksheets[0].map { |row| row.cells.map { it&.value } }.flatten
      expect(values).to include('Parking')
      expect(values.compact.join(' ')).not_to include('Hot topic')
    end

    it 'leaves out auto tags, even on a public tag' do
      auto_tag = create(:input_topic, project: proposal.project, title_multiloc: { 'en' => 'Guessed' })
      IdeasInputTopic.create!(idea: proposal, input_topic: auto_tag, auto_tagging_method: 'nlp_topic')
      xlsx = described_class.new.generate_for_input(Idea.find(proposal.id))

      values = RubyXL::Parser.parse_buffer(xlsx).worksheets[0].map { |row| row.cells.map { it&.value } }.flatten
      expect(values).to include('Parking')
      expect(values.compact.join(' ')).not_to include('Guessed')
    end
  end
end
