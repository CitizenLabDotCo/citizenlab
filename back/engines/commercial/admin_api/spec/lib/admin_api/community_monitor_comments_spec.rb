# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::CommunityMonitorComments do
  let(:phase) { create(:community_monitor_survey_phase) }
  let(:form) { create(:custom_form, participation_context: phase) }
  let!(:safety) { create(:custom_field_sentiment_linear_scale, resource: form, ask_follow_up: true) }
  let!(:trust) { create(:custom_field_sentiment_linear_scale, resource: form, ask_follow_up: true) }

  def read(question: safety, period: '2026-Q4', **more)
    described_class.new(question_id: question.id, period: period, phase: phase, **more).to_h
  end

  def answer!(created_at, value, comment, question: safety, author: create(:user), **attributes)
    response = create(:native_survey_response, project: phase.project, creation_phase: phase, author: author, created_at: created_at, **attributes)
    create(:custom_field_answer, answerable: response, custom_field: question, value: value)
    create(:custom_field_answer, answerable: response, custom_field: question, key: "#{question.key}_follow_up", value: comment) if comment
    response
  end

  def exclude_staff!
    settings = AppConfiguration.instance.settings
    settings['core']['exclude_admins_and_moderators_from_statistics'] = true
    AppConfiguration.instance.update_column(:settings, settings)
  end

  before { create(:idea_status_proposed) }

  context 'with comments' do
    before do
      answer!(Time.utc(2026, 10, 5, 12), 2, 'Too dark at night')
      answer!(Time.utc(2026, 11, 5, 12), 4, 'More police on the street')
      answer!(Time.utc(2026, 12, 5, 12), 3, "  \n ")
      answer!(Time.utc(2026, 12, 6, 12), 5, nil)
      answer!(Time.utc(2026, 12, 7, 12), 1, 'From the town hall', author: create(:admin))
      answer!(Time.utc(2026, 12, 8, 12), 1, 'Not sent yet', publication_status: 'submitted')
      answer!(Time.utc(2026, 8, 5, 12), 1, 'In the summer')
      answer!(Time.utc(2026, 11, 6, 12), 2, 'About trust', question: trust)
    end

    it 'gives the comments of the question in the quarter, the newest first, with the answer each explains and nothing more' do
      expect(read).to eq(
        comments: [{ text: 'From the town hall', value: 1 }, { text: 'More police on the street', value: 4 }, { text: 'Too dark at night', value: 2 }],
        total: 3, page: 1, per_page: 20, summary: nil
      )
      expect(read(period: '2026-Q3')[:comments]).to eq [{ text: 'In the summer', value: 1 }]
      expect(read(question: trust)[:comments]).to eq [{ text: 'About trust', value: 2 }]
    end

    it 'leaves out the comments of admins and moderators when the platform setting says so' do
      exclude_staff!

      expect(read[:comments].pluck(:text)).to eq ['More police on the street', 'Too dark at night']
    end

    where(:feeling, :texts) do
      [
        ['negative', ['From the town hall', 'Too dark at night']],
        ['neutral', []],
        ['positive', ['More police on the street']]
      ]
    end

    with_them do
      it 'keeps the comments of one feeling' do
        expect(read(feeling: feeling)).to include(comments: texts.map { include(text: it) }, total: texts.size)
      end
    end
  end

  it 'takes the quarter in the time of the platform' do
    answer!(Time.utc(2026, 9, 30, 22, 30), 2, 'Just after midnight in Brussels')

    Time.use_zone('Europe/Brussels') do
      expect(read[:comments].pluck(:text)).to eq ['Just after midnight in Brussels']
      expect(read(period: '2026-Q3')[:comments]).to eq []
    end
  end

  it 'gives one page of 20, and the total' do
    25.times { |day| answer!(Time.utc(2026, 10, day + 1, 12), 3, "Comment #{day + 1}") }

    expect(read).to include(total: 25, page: 1, per_page: 20)
    expect(read[:comments].pluck(:text)).to eq((6..25).map { "Comment #{it}" }.reverse)
    expect(read(page: '2')[:comments].pluck(:text)).to eq((1..5).map { "Comment #{it}" }.reverse)
    expect(read(page: 3)).to include(comments: [], total: 25, page: 3)
  end

  describe 'the summary' do
    let(:analysis) { create(:survey_analysis, phase: phase, main_custom_field: safety) }

    def summary!(from:, to: nil, text: 'People want more light.', state: 'succeeded', inputs: 2, follow_up: true, more: {}, **attributes)
      task = create(:summarization_task, analysis: analysis, state: state, ended_at: (Time.now if state == 'succeeded'))
      filters = { published_at_from: from, published_at_to: to || from.to_date.end_of_quarter.iso8601, input_custom_field_no_empty_values: true, **more }
      filters[:input_follow_up_not_empty] = true if follow_up
      create(:summary, summary: text, background_task: task, insight_attributes: { analysis: analysis, filters: filters, inputs_ids: Array.new(inputs) { SecureRandom.uuid } }, **attributes)
    end

    it 'is the newest summary that the dashboard made for the question and the quarter' do
      summary!(from: '2026-10-01', text: 'An older one.', generated_at: Time.utc(2026, 11, 1, 9))
      summary!(from: '2026-10-01', inputs: 12, generated_at: Time.utc(2026, 12, 1, 9))
      summary!(from: '2026-07-01', text: 'Of the summer.', generated_at: Time.utc(2026, 12, 2, 9))

      expect(read[:summary]).to eq(text: 'People want more light.', generated_at: '2026-12-01T09:00:00Z', comments: 12)
      expect(read(period: '2026-Q3')[:summary]).to include(text: 'Of the summer.')
      expect(read(question: trust)[:summary]).to be_nil
    end

    it 'is not a summary that is not ready, nor one that is not about the comments' do
      summary!(from: '2026-10-01', state: 'in_progress')
      summary!(from: '2026-10-01', text: nil)
      summary!(from: '2026-10-01', follow_up: false)

      expect(read[:summary]).to be_nil
    end

    it 'is not a summary of more than the quarter, nor one with a filter of a person' do
      summary!(from: '2026-10-01', to: '2027-03-31')
      summary!(from: '2026-10-01', more: { search: 'light' })

      expect(read[:summary]).to be_nil
      expect(read(period: '2027-Q1')[:summary]).to be_nil
    end

    it 'is not there when the insights of the question are hidden on the dashboard' do
      summary!(from: '2026-10-01')
      analysis.update!(show_insights: false)

      expect(read[:summary]).to be_nil
    end

    it 'has no ids of answers in its text' do
      summary!(from: '2026-10-01', text: 'More light [52247442-b9a9-4a74-a6a1-898e9d6e2da7], and police [0c1d2e3f-b9a9-4a74-a6a1-898e9d6e2da7] 0c1d2e3f-b9a9-4a74-a6a1-898e9d6e2da8.')

      expect(read[:summary][:text]).to eq 'More light and police.'
    end
  end

  where(:arguments) do
    [[{ period: nil }], [{ period: '2026' }], [{ period: '2026-Q5' }], [{ feeling: 'angry' }], [{ page: '0' }], [{ page: 'two' }]]
  end

  with_them do
    it 'refuses a request that it cannot read' do
      expect { read(**arguments) }.to raise_error(described_class::Refused) { expect(it.code).to eq 'invalid' }
    end
  end

  it 'does not know a question of another form, a question that is no sentiment question, or a monitor that is off' do
    other = create(:custom_field_sentiment_linear_scale, resource: create(:custom_form))
    text = create(:custom_field_text, resource: form)

    [other, text].each do |question|
      expect { read(question: question) }.to raise_error(described_class::Refused) { expect(it.code).to eq 'not_found' }
    end
    expect { described_class.new(question_id: safety.id, period: '2026-Q4', phase: nil).to_h }
      .to raise_error(described_class::Refused) { expect(it.code).to eq 'not_found' }
  end
end
