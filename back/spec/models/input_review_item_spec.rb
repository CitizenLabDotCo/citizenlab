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

  it 'takes a known reason to be rejected, or none' do
    expect(build(:input_review_item, status: 'rejected', raw_text: nil, reject_reason: nil)).to be_valid
    expect(build(:input_review_item, status: 'rejected', reject_reason: 'boring')).not_to be_valid
  end

  it 'only takes known decisions on its proposals' do
    expect(build(:input_review_item, decisions: { '0' => { 'decision' => 'discarded' } })).to be_valid
    expect(build(:input_review_item, decisions: { '0' => { 'decision' => 'maybe' } })).not_to be_valid
    expect(build(:input_review_item, decisions: { '0' => 'added' })).not_to be_valid
  end

  describe 'proposals' do
    let(:ideation_phase) { create(:phase, participation_method: 'ideation') }
    let(:contributions) { [{ 'title' => 'Shade', 'text' => 'Add shade.' }, { 'title' => 'Toilets', 'text' => 'Open them.' }] }

    it 'has one proposal when matching answers, even before AI read the message' do
      expect(build(:input_review_item).proposal_count).to eq 1
    end

    it 'has a proposal per contribution' do
      item = build(:input_review_item, phase: ideation_phase, ai_result: { 'contributions' => contributions })

      expect(item.proposal_count).to eq 2
      expect(build(:input_review_item, phase: ideation_phase).proposal_count).to eq 0
    end

    it 'is all decided once every proposal is' do
      item = build(:input_review_item, phase: ideation_phase, ai_result: { 'contributions' => contributions },
        decisions: { '1' => { 'decision' => 'discarded' } })

      expect(item.decided?(1)).to be true
      expect(item.all_decided?).to be false

      item.decisions['0'] = { 'decision' => 'added', 'input_id' => SecureRandom.uuid }
      expect(item.all_decided?).to be true
    end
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
