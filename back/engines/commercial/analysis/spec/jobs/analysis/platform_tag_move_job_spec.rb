# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::PlatformTagMoveJob do
  before { create(:idea_status_proposed) }

  it 'moves the tags of every analysis on the platform, and can run again' do
    project_analysis = create(:analysis)
    project_idea = create(:idea, project: project_analysis.project)
    create(:tagging, tag: create(:tag, analysis: project_analysis, name: 'Bikes'), input: project_idea)

    survey_phase = create(:native_survey_phase)
    form = create(:custom_form, participation_context: survey_phase)
    survey_analysis = create(:survey_analysis, phase: survey_phase, main_custom_field: create(:custom_field_text, resource: form))
    response = create(:native_survey_response, project: survey_phase.project, creation_phase: survey_phase, phases: [survey_phase])
    create(:tagging, tag: create(:tag, analysis: survey_analysis, name: 'Trees'), input: response)

    2.times { described_class.perform_now }

    expect(project_analysis.project.input_topics.sole).to have_attributes(internal: true, ideas: [project_idea])
    expect(survey_phase.project.input_topics.sole).to have_attributes(internal: true, ideas: [response])
  end
end
