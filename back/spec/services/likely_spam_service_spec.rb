# frozen_string_literal: true

require 'rails_helper'

describe LikelySpamService do
  let(:service) { described_class.new }
  let(:project) { create(:single_phase_native_survey_project) }
  let(:phase) { project.phases.first }
  let(:form) { create(:custom_form, participation_context: phase) }
  let(:pet_field) { create(:custom_field_select, :with_options, resource: form, key: 'pet') }
  let(:comment_field) { create(:custom_field_text, resource: form, key: 'comment') }
  let(:start) { Time.zone.parse('2026-12-01 10:00') }

  before { create(:idea_status_proposed) }

  # A survey response sent `minutes` after the start, with the given answers.
  def response(comment: nil, pet: nil, minutes: 0, in_phase: phase, channel: 'online')
    answers = [
      (build(:custom_field_answer, custom_field: comment_field, value: comment) if comment),
      (build(:custom_field_answer, custom_field: pet_field, value: pet) if pet)
    ].compact
    sent_at = start + minutes.minutes
    create(
      :native_survey_response,
      project: in_phase.project, creation_phase: in_phase, channel:,
      title_multiloc: {}, body_multiloc: {}, custom_field_answers: answers,
      submitted_at: sent_at, published_at: sent_at
    )
  end

  def reasons(idea)
    idea.reload.spam_check&.active_reasons
  end

  describe '#scan!' do
    it 'flags the same text as an earlier response as a duplicate, but not the first one' do
      first = response(comment: 'Visit my page for cheap watches', minutes: 0)
      copy = response(comment: 'visit my page for CHEAP watches!', minutes: 60)
      other = response(comment: 'The playground needs more shade', minutes: 120)

      expect(service.scan!(phase)).to eq 1
      expect(reasons(first)).to eq []
      expect(reasons(copy)).to eq ['duplicate']
      expect(reasons(other)).to eq []
    end

    it 'does not flag short texts that are the same' do
      response(comment: 'No idea', minutes: 0)
      copy = response(comment: 'No idea', minutes: 60)

      service.scan!(phase)
      expect(reasons(copy)).to eq []
    end

    it 'only compares responses in the same phase' do
      other_phase = create(:single_phase_native_survey_project).phases.first
      response(comment: 'Visit my page for cheap watches', in_phase: other_phase)
      response_in_phase = response(comment: 'Visit my page for cheap watches', minutes: 60)

      service.scan!(phase)
      expect(reasons(response_in_phase)).to eq []
    end

    it 'flags a burst of responses with the same text' do
      text = 'Visit my page for cheap watches'
      first, *copies = Array.new(5) { |i| response(comment: text, pet: 'option1', minutes: i * 2) }
      later = response(comment: text, minutes: 60)

      expect(service.scan!(phase)).to eq 6
      expect(reasons(first)).to eq ['burst']
      expect(copies.map { reasons(it) }).to all(eq %w[duplicate burst])
      expect(reasons(later)).to eq ['duplicate']
    end

    it 'flags a burst of empty responses' do
      burst = Array.new(5) { |i| response(minutes: i) }

      service.scan!(phase)
      expect(burst.map { reasons(it) }).to all(eq ['burst'])
    end

    # Many people picking the same options at once is normal, e.g. at an event.
    it 'does not flag many responses with the same picked options close together' do
      responses = Array.new(10) { |i| response(pet: 'option1', minutes: i / 2.0) }

      expect(service.scan!(phase)).to eq 0
      expect(responses.map { reasons(it) }).to all(eq [])
    end

    it 'does not flag a few empty responses close together' do
      responses = Array.new(4) { |i| response(minutes: i) }

      service.scan!(phase)
      expect(responses.map { reasons(it) }).to all(eq [])
    end

    it 'flags gibberish and texts that are mostly links' do
      gibberish = response(comment: 'sdfghjkl')
      links = response(comment: 'https://spam.example.com/offer', minutes: 30)

      service.scan!(phase)
      expect(reasons(gibberish)).to eq ['gibberish']
      expect(reasons(links)).to eq ['links']
    end

    it 'leaves out responses added by managers' do
      paper = response(comment: 'sdfghjkl', channel: 'paper')

      service.scan!(phase)
      expect(paper.reload.spam_check).to be_nil
    end

    it 'does not flag a response again for reasons a manager dismissed' do
      gibberish = response(comment: 'sdfghjkl')
      service.scan!(phase)
      IdeaSpamCheck.where(idea: gibberish).dismiss_all

      expect(service.scan!(phase)).to eq 0
      expect(gibberish.reload.spam_check.reasons).to eq ['gibberish']
    end

    it 'flags a dismissed response again for a new reason' do
      response(comment: 'sdfghjkl sdfghjkl sdf', minutes: 0)
      copy = response(comment: 'sdfghjkl sdfghjkl sdf', minutes: 60)
      IdeaSpamCheck.create!(idea: copy, reasons: ['gibberish'], dismissed_reasons: ['gibberish'])

      service.scan!(phase)
      expect(reasons(copy)).to eq ['duplicate']
    end

    it 'flags ideas with the same title and description' do
      ideation_phase = create(:single_phase_ideation_project).phases.first
      attributes = { project: ideation_phase.project, phases: [ideation_phase], body_multiloc: { 'en' => '<p>Cheap watches here</p>' } }
      create(:idea, **attributes, published_at: start)
      copy = create(:idea, **attributes, published_at: start + 1.hour)

      service.scan!(ideation_phase)
      expect(reasons(copy)).to eq ['duplicate']
    end
  end

  describe '#check!' do
    it 'flags a new response that repeats an earlier one' do
      first = response(comment: 'Visit my page for cheap watches', minutes: 0)
      service.check!(first)
      copy = response(comment: 'Visit my page for cheap watches', minutes: 5)

      service.check!(copy)
      expect(reasons(first)).to eq []
      expect(reasons(copy)).to eq ['duplicate']
    end

    it 'flags the earlier responses of a burst when a new response makes it' do
      earlier = Array.new(4) { |i| response(minutes: i).tap { service.check!(it) } }
      expect(earlier.map { reasons(it) }).to all(eq [])

      last = response(minutes: 5)
      service.check!(last)
      expect([*earlier, last].map { reasons(it) }).to all(eq ['burst'])
    end

    it 'agrees with a scan of the phase' do
      responses = [
        response(comment: 'Visit my page for cheap watches', minutes: 0),
        response(comment: 'Visit my page for cheap watches', minutes: 1),
        response(comment: 'sdfghjkl', minutes: 2)
      ] + Array.new(5) { |i| response(minutes: 3 + i) } + Array.new(5) { |i| response(pet: 'option1', minutes: 3 + i) }
      responses.each { service.check!(it) }
      checked = responses.map { reasons(it) }

      service.scan!(phase)
      expect(responses.map { reasons(it) }).to eq checked
    end

    it 'does not check drafts' do
      draft = response(comment: 'sdfghjkl').tap { it.update_columns(publication_status: 'draft') }

      service.check!(draft)
      expect(draft.reload.spam_check).to be_nil
    end
  end
end
