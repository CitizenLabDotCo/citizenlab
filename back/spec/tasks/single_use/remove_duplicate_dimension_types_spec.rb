# frozen_string_literal: true

require 'rails_helper'

# NOTE: single-use task specs are excluded from the suite (see spec_helper's `config.pattern`).
# rubocop:disable RSpec/DescribeClass
describe 'single_use:remove_duplicate_dimension_types' do
  let(:task) { Rake::Task['single_use:remove_duplicate_dimension_types'] }

  # As on production: copies of a type without a parent, which the unique index lets through, and
  # a type that is no longer in the list.
  def store_copies_and_unused_type
    3.times { Analytics::DimensionType.create!(name: 'basket', parent: nil) }
    Analytics::DimensionType.create!(name: 'follower', parent: 'topic')
  end

  def pairs
    Analytics::DimensionType.pluck(:name, :parent)
  end

  before do
    load_rake_tasks_if_not_loaded
    Analytics::PopulateDimensionsService.populate_types
  end

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it 'changes nothing in a dry run, and reports what it would remove' do
    store_copies_and_unused_type

    expect { task.invoke }
      .to not_change(Analytics::DimensionType, :count)
      .and output(/Changes: 1 \(not written — dry run\).*Deletes: 1 \(not written — dry run\)/m).to_stdout
  end

  it 'keeps one row of each listed type and removes the unused type' do
    store_copies_and_unused_type

    expect { task.invoke('execute') }.to output.to_stdout

    expect(pairs).to match_array(Analytics::PopulateDimensionsService.types.map { |type| type.values_at(:name, :parent) })
  end

  it 'leaves a platform with nothing to fix alone' do
    expect { task.invoke('execute') }
      .to not_change { Analytics::DimensionType.order(:id).pluck(:id) }
      .and output(/Nothing to do/).to_stdout
  end

  it 'makes the participations view return each row once' do
    create(:basket)
    store_copies_and_unused_type
    expect(Analytics::FactParticipation.count).to eq 4

    expect { task.invoke('execute') }.to output.to_stdout

    expect(Analytics::FactParticipation.count).to eq 1
  end

  it 'lists published participation widgets that show votes, without changing them' do
    report = create(:report, phase: create(:phase))
    report.layout.update!(craftjs_json: { 'ROOT' => {}, 'w1' => { 'type' => { 'resolvedName' => 'ParticipationWidget' } } })
    unit = create(:published_graph_data_unit, report: report, graph_id: 'w1', data: [[], [], [{ 'count' => 3 }]])

    expect { task.invoke('execute') }
      .to not_change { unit.reload.data }
      .and output(/Published participation widgets with votes.*report #{report.id}, widget w1/m).to_stdout
  end
end
# rubocop:enable RSpec/DescribeClass
