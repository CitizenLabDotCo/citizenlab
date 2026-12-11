# frozen_string_literal: true

require 'rails_helper'

describe ReportBuilder::Composition::QuoteCheck do
  subject(:check) { described_class.new(project) }

  let(:project) { create(:project) }
  let!(:idea) do
    create(
      :idea, project: project,
      body_multiloc: { 'en' => '<p>The crossing at Mill Lane isn’t safe for <b>children</b> walking to school.</p>' }
    )
  end

  it 'accepts a quote that is in an idea word for word, whatever its markup and apostrophes' do
    text = "One resident wrote: “The crossing at Mill Lane isn't safe for children walking to school.”"

    expect(check.unverified([text])).to be_empty
  end

  it 'accepts a quote with a marked cut' do
    expect(check.unverified(['“The crossing at Mill Lane … children walking to school”'])).to be_empty
  end

  it 'names a quote that was continued with words nobody wrote' do
    quote = 'The crossing at Mill Lane isn’t safe for children and the lights are always broken'

    expect(check.unverified(["A resident said “#{quote}”."])).to eq [quote]
  end

  it 'names a quote that is in no input at all' do
    expect(check.unverified(['"We need a chronic lack of parking addressed now"']))
      .to eq ['We need a chronic lack of parking addressed now']
  end

  it 'finds quotes in comments and in official replies' do
    create(:comment, idea: idea, body_multiloc: { 'en' => 'I cross there every single morning.' })
    create(:official_feedback, idea: idea, body_multiloc: { 'en' => 'The crossing will be rebuilt in spring.' })

    expect(check.unverified(['“I cross there every single morning”', '“The crossing will be rebuilt in spring”']))
      .to be_empty
  end

  it 'finds quotes in the open answers of a survey' do
    question = create(:custom_field_text, resource: create(:custom_form, participation_context: project))
    create(:custom_field_answer, answerable: idea, custom_field: question, key: question.key,
      value: 'More benches along the river walk please.')

    expect(check.unverified(['“More benches along the river walk please.”'])).to be_empty
  end

  it 'leaves a short phrase in quotation marks alone' do
    expect(check.unverified(['Publish a “You said, we did” update.'])).to be_empty
  end

  it 'accepts text it was told may be quoted' do
    check.allow('Add this line: the mayor thanked everyone who took part this year.')

    expect(check.unverified(['“the mayor thanked everyone who took part this year”'])).to be_empty
  end

  it 'does not read another project' do
    create(:idea, body_multiloc: { 'en' => 'A sentence that only the other project holds.' })

    expect(check.unverified(['“A sentence that only the other project holds”'])).not_to be_empty
  end
end
