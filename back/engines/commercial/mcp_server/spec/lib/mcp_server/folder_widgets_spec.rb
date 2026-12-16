# frozen_string_literal: true

require 'rails_helper'

# Guards against the folder widget rules (FolderWidgetSpecs::SPECS) and the LLM-facing docs
# drifting apart.
describe McpServer::FolderWidgets do
  let(:specs) { ContentBuilder::Craftjs::FolderWidgetSpecs::SPECS }

  describe 'DOCS' do
    it 'documents only widgets that exist in the folder specs' do
      expect(described_class::DOCS.keys - specs.keys).to be_empty
    end

    it 'partitions the folder specs exactly into documented and explicitly undocumented widgets' do
      covered = described_class::ALL_DOCS.keys + described_class::UNDOCUMENTED_WIDGETS

      expect(covered).to match_array(specs.keys)
    end

    it 'documents every enum value (except the legacy empty string)' do
      described_class::ALL_DOCS.each do |name, doc|
        (specs.dig(name, 'enums') || {}).each do |prop, values|
          values.compact_blank.each do |value|
            expect(doc).to include(value), "expected the #{name} doc to mention #{prop} value '#{value}'"
          end
        end
      end
    end

    it 'documents every linkedNodes slot name' do
      described_class::ALL_DOCS.each do |name, doc|
        (specs.dig(name, 'slots') || []).each do |slot|
          expect(doc).to include(slot), "expected the #{name} doc to mention slot '#{slot}'"
        end
      end
    end
  end

  describe '.reference_for' do
    it 'uses the folder docs over the shared ones' do
      reference = described_class.reference_for(%w[Published TextMultiloc])

      expect(reference).to include(described_class::FORMAT_RULES)
      expect(reference).to include(described_class::DOCS['Published'])
      expect(reference).not_to include(McpServer::HomepageWidgets::DOCS['Published'])
      expect(reference).to include(McpServer::LayoutWidgets::DOCS['TextMultiloc'])
    end
  end
end
