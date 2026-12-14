# frozen_string_literal: true

require 'rails_helper'

describe IdeasInputTopicPolicy do
  let(:project) { create(:single_phase_ideation_project) }
  let(:topic) { create(:input_topic, project:) }
  let!(:manual) { IdeasInputTopic.create!(idea: create(:idea, project:), input_topic: topic) }
  let!(:auto) { IdeasInputTopic.create!(idea: create(:idea, project:), input_topic: topic, auto_tagging_method: 'sentiment') }

  def resolve(user)
    described_class::Scope.new(user, IdeasInputTopic).resolve
  end

  it 'shows the manual taggings only to visitors and residents' do
    expect(resolve(nil)).to contain_exactly(manual)
    expect(resolve(create(:user))).to contain_exactly(manual)
  end

  it "shows the auto taggings too to the project's moderators and admins" do
    expect(resolve(create(:project_moderator, projects: [project]))).to contain_exactly(manual, auto)
    expect(resolve(create(:admin))).to contain_exactly(manual, auto)
  end

  it 'hides the auto taggings from moderators of other projects' do
    expect(resolve(create(:project_moderator))).to contain_exactly(manual)
  end
end
