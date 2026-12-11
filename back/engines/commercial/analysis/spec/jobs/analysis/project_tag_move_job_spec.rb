# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::ProjectTagMoveJob do
  it 'moves the tags of the analysis' do
    analysis = create(:analysis)
    idea = create(:idea, project: analysis.project)
    create(:tagging, tag: create(:tag, analysis: analysis, name: 'Bikes'), input: idea)

    described_class.perform_now(analysis)

    expect(analysis.project.input_topics.sole).to have_attributes(internal: true, ideas: [idea])
  end
end
