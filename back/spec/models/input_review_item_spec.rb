# frozen_string_literal: true

require 'rails_helper'

RSpec.describe InputReviewItem do
  it 'has a valid factory' do
    expect(build(:input_review_item)).to be_valid
  end

  it 'only takes survey and ideation phases' do
    expect(build(:input_review_item, phase: create(:information_phase))).not_to be_valid
    expect(build(:input_review_item, phase: create(:phase, participation_method: 'ideation'))).to be_valid
  end

  it 'needs the message while it is pending, but not once decided on' do
    expect(build(:input_review_item, raw_text: '')).not_to be_valid
    expect(build(:input_review_item, raw_text: nil, status: 'rejected', reject_reason: 'spam')).to be_valid
    expect(build(:input_review_item, raw_text: nil, status: 'approved')).to be_valid
  end

  it 'needs a known reason to be rejected' do
    expect(build(:input_review_item, status: 'rejected', reject_reason: nil)).not_to be_valid
    expect(build(:input_review_item, status: 'rejected', reject_reason: 'boring')).not_to be_valid
  end

  it 'only takes channels other than online and spreadsheet' do
    expect(build(:input_review_item, channel: 'online')).not_to be_valid
    expect(build(:input_review_item, channel: 'audio')).to be_valid
  end

  describe 'from_label' do
    it 'masks phone numbers and email addresses' do
      expect(create(:input_review_item, from_label: '+31 6 1234 4417').from_label).to eq '+31 ••••4417'
      expect(create(:input_review_item, from_label: 'h.jansen@mail.nl').from_label).to eq 'h••••@mail.nl'
    end

    it 'keeps other labels' do
      expect(create(:input_review_item, from_label: 'Voicemail, 0:48').from_label).to eq 'Voicemail, 0:48'
    end
  end

  describe '#matches_answers?' do
    it 'is true for a single message to a survey only' do
      ideation_phase = create(:phase, participation_method: 'ideation')

      expect(build(:input_review_item).matches_answers?).to be true
      expect(build(:input_review_item, kind: 'group_chat').matches_answers?).to be false
      expect(build(:input_review_item, phase: ideation_phase).matches_answers?).to be false
    end
  end

  it 'is deleted with its phase' do
    item = create(:input_review_item)
    item.phase.destroy!

    expect(described_class.exists?(item.id)).to be false
  end

  it 'is deleted with its project' do
    item = create(:input_review_item)
    item.phase.project.destroy!

    expect(described_class.exists?(item.id)).to be false
  end

  it 'lists pending items first' do
    rejected = create(:input_review_item, status: 'rejected', reject_reason: 'spam', received_at: 1.hour.ago)
    older = create(:input_review_item, received_at: 2.days.ago)
    newer = create(:input_review_item, received_at: 1.day.ago)

    expect(described_class.pending_first).to eq [newer, older, rejected]
  end
end
