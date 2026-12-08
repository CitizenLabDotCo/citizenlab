# frozen_string_literal: true

require 'rails_helper'

RSpec.describe IdeaSource do
  subject(:idea_source) { build(:idea_source) }

  it { is_expected.to be_valid }

  describe 'associations' do
    it { is_expected.to belong_to(:idea) }

    it 'is deleted with its idea' do
      idea_source.save!

      expect { idea_source.idea.destroy! }.to change(described_class, :count).by(-1)
    end
  end

  describe 'validations' do
    it { is_expected.to validate_inclusion_of(:entry_point).in_array(described_class::ENTRY_POINTS) }

    it 'allows one source per idea' do
      idea_source.save!

      expect(build(:idea_source, idea: idea_source.idea)).not_to be_valid
    end
  end

  describe '.record' do
    let(:idea) { create(:idea) }

    it 'creates the source of the idea' do
      source = described_class.record(
        idea,
        entry_point: 'popup_on_visit', referrer_domain: 'www.op-online.de', utm_campaign: 'newsletter-dec'
      )

      expect(source).to be_persisted
      expect(source).to have_attributes(
        idea: idea, entry_point: 'popup_on_visit', referrer_domain: 'www.op-online.de', utm_campaign: 'newsletter-dec'
      )
    end

    it 'stores an entry point it does not know as unknown' do
      expect(described_class.record(idea, entry_point: 'banner').entry_point).to eq 'unknown'
    end

    it 'stores a missing entry point as unknown' do
      expect(described_class.record(idea, {}).entry_point).to eq 'unknown'
    end

    it 'ignores attributes that are not part of a source' do
      source = described_class.record(idea, entry_point: 'cta_widget', idea_id: create(:idea).id, id: SecureRandom.uuid)

      expect(source.idea).to eq idea
    end

    it 'reports a source that cannot be saved instead of raising' do
      create(:idea_source, idea: idea)
      expect(ErrorReporter).to receive(:report).with(an_instance_of(ActiveRecord::RecordInvalid))

      expect(described_class.record(idea, entry_point: 'popup_on_visit')).to be_nil
    end

    it 'leaves the surrounding transaction usable when the insert fails' do
      idea.destroy!
      allow(ErrorReporter).to receive(:report)

      described_class.transaction do
        described_class.record(idea, entry_point: 'popup_on_visit')

        expect { create(:idea) }.not_to raise_error
      end
      expect(ErrorReporter).to have_received(:report).with(an_instance_of(ActiveRecord::InvalidForeignKey))
    end
  end

  describe 'utm_campaign' do
    using RSpec::Parameterized::TableSyntax

    where(:case_name, :input, :stored) do
      'a plain tag'              | 'newsletter-dec'            | 'newsletter-dec'
      'upper case and spaces'    | '  Newsletter_Dec.2026 '    | 'newsletter_dec.2026'
      'letters with accents'     | 'Lettre-Décembre'           | 'lettre-décembre'
      'an empty value'           | ''                          | nil
      'no value'                 | nil                         | nil
      'a space inside'           | 'newsletter dec'            | nil
      'more than 100 characters' | ('a' * 101)                 | nil
      'a script tag'             | '<script>alert(1)</script>' | nil
      'a javascript address'     | 'javascript:alert(1)'       | nil
      'a spreadsheet formula'    | '=cmd|calc'                 | nil
    end

    with_them do
      it 'stores a tag that fits and drops any other' do
        idea_source.utm_campaign = input

        expect(idea_source).to be_valid
        expect(idea_source.utm_campaign).to eq stored
      end
    end
  end

  describe 'referrer_domain' do
    using RSpec::Parameterized::TableSyntax

    where(:case_name, :input, :stored) do
      'a host name'             | 'www.op-online.de'                 | 'www.op-online.de'
      'upper case and spaces'   | ' WWW.Example.COM '                | 'www.example.com'
      'an empty value'          | ''                                 | nil
      'no value'                | nil                                | nil
      'a full address'          | 'https://mail.example.com/inbox/1' | nil
      'a host name with a path' | 'example.com/search?q=jan'         | nil
      'a script tag'            | '<script>alert(1)</script>'        | nil
    end

    with_them do
      it 'stores a host name and drops anything else' do
        idea_source.referrer_domain = input

        expect(idea_source).to be_valid
        expect(idea_source.referrer_domain).to eq stored
      end
    end
  end
end
