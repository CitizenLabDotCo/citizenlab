# frozen_string_literal: true

require 'rails_helper'

RSpec.describe IdeaSpamCheck do
  let(:idea) { create(:idea) }

  it 'rejects unknown reasons' do
    expect(build(:idea_spam_check, idea:, reasons: ['rude'])).not_to be_valid
  end

  it 'is deleted with its input' do
    create(:idea_spam_check, idea:)
    expect { idea.destroy! }.to change(described_class, :count).by(-1)
  end

  describe '.likely_spam' do
    it 'lists the checks with a reason no manager dismissed' do
      flagged = create(:idea_spam_check, reasons: %w[duplicate burst], dismissed_reasons: ['duplicate'])
      create(:idea_spam_check, reasons: ['duplicate'], dismissed_reasons: ['duplicate'])
      create(:idea_spam_check, reasons: [])

      expect(described_class.likely_spam).to contain_exactly(flagged)
    end
  end

  describe '.dismiss_all' do
    it 'dismisses the current reasons and keeps the ones dismissed before' do
      check = create(:idea_spam_check, reasons: ['burst'], dismissed_reasons: ['duplicate'])

      described_class.where(id: check.id).dismiss_all
      expect(check.reload.dismissed_reasons).to contain_exactly('burst', 'duplicate')
      expect(check).not_to be_likely_spam
    end
  end
end
