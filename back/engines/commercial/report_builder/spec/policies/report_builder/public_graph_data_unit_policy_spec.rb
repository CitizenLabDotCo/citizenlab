# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::PublicGraphDataUnitPolicy do
  subject { described_class.new(user, { resolved_name: resolved_name, props: props.with_indifferent_access }) }

  let(:user) { nil }
  let(:resolved_name) { 'LiveFiguresWidget' }
  let(:props) { { scope_type: 'platform' } }

  context 'when a visitor asks for a public query on platform scope' do
    it { is_expected.to permit(:public) }
  end

  context 'when the query is not public' do
    let(:resolved_name) { 'VisitorsWidget' }

    it { is_expected.not_to permit(:public) }

    context 'when the user is an admin' do
      let(:user) { build(:admin) }

      it { is_expected.not_to permit(:public) }
    end
  end

  context 'when the scope is unknown' do
    let(:props) { { scope_type: 'galaxy' } }

    it { is_expected.not_to permit(:public) }
  end

  context 'when the scope is missing' do
    let(:props) { { project_id: 'some-id' } }

    it { is_expected.not_to permit(:public) }
  end
end
