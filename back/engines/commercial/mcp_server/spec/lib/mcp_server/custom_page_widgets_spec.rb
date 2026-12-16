# frozen_string_literal: true

require 'rails_helper'

# Guards against the custom page widget rules (WidgetSpecs::CUSTOM_PAGE_SPECS) and the LLM-facing
# docs drifting apart.
describe McpServer::CustomPageWidgets do
  let(:specs) { ContentBuilder::Craftjs::WidgetSpecs::CUSTOM_PAGE_SPECS }

  describe 'DOCS' do
    it 'documents only widgets that exist in the custom page specs' do
      expect(described_class::DOCS.keys - specs.keys).to be_empty
    end

    it 'partitions the custom page specs exactly into documented and explicitly undocumented widgets' do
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

  describe 'PROJECT_PAGE_ONLY_WIDGETS' do
    it 'names only custom page widgets' do
      expect(specs.keys).to include(*described_class::PROJECT_PAGE_ONLY_WIDGETS)
    end
  end

  describe '.reference_for' do
    it 'uses the custom page docs over the shared ones' do
      reference = described_class.reference_for(%w[EventsList TextMultiloc])

      expect(reference).to include(described_class::FORMAT_RULES)
      expect(reference).to include(described_class::DOCS['EventsList'])
      expect(reference).not_to include(McpServer::LayoutWidgets::DOCS['EventsList'])
      expect(reference).to include(McpServer::LayoutWidgets::DOCS['TextMultiloc'])
    end
  end
end
