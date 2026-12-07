# frozen_string_literal: true

# Named `*_spec.ignore.rb` as the task has run, so the default run skips it. It passes only on a
# schema from before 20261207180000_make_dimension_types_unique_with_null_parents, whose index
# refuses the copies these examples store.

require 'rails_helper'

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

  it 'reports the rows before and after' do
    store_copies_and_unused_type

    expect { task.invoke('execute') }.to output.to_stdout

    change = JSON.parse(File.read('remove_duplicate_dimension_types.json'))['changes'].first
    expect(change.values_at('old_value', 'new_value')).to eq [20, 16]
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

  context 'with published widgets' do
    let(:report) { create(:report, phase: create(:phase)) }
    let(:participation_widget) { { 'type' => { 'resolvedName' => 'ParticipationWidget' } } }
    let(:no_votes) { [{ 'count' => 0 }] }

    def publish(graph_id, data)
      create(:published_graph_data_unit, report: report, graph_id: graph_id, data: data)
    end

    before do
      report.layout.update!(craftjs_json: {
        'ROOT' => {},
        'votes' => participation_widget,
        'compared' => participation_widget,
        'none' => participation_widget,
        'other' => { 'type' => { 'resolvedName' => 'TextMultiloc' } }
      })
    end

    it 'lists participation widgets that show votes, without changing them' do
      unit = publish('votes', [[], [], [{ 'count' => 3 }]])

      expect { task.invoke('execute') }
        .to not_change { unit.reload.data }
        .and output(/Published participation widgets with votes.*report #{report.id}, widget votes/m).to_stdout
    end

    it 'lists a widget with votes only in its comparison period' do
      publish('compared', [[], [], [], no_votes, no_votes, [{ 'count' => 900 }]])

      expect { task.invoke }.to output(/report #{report.id}, widget compared/).to_stdout
    end

    it 'leaves out widgets without votes and other widgets' do
      publish('none', [[], [], [], no_votes, no_votes, no_votes])
      publish('other', [[], [], [{ 'count' => 3 }]])

      expect { task.invoke }.to output(/\A(?!.*Published participation widgets)/m).to_stdout
    end

    it 'writes the list to its own file, in a dry run too' do
      publish('votes', [[], [], [{ 'count' => 3 }]])
      list = [{ 'host' => Tenant.current.host, 'report_id' => report.id, 'graph_id' => 'votes' }]

      expect { task.invoke }.to output(/Widgets to check/).to_stdout
      expect(JSON.parse(File.read('remove_duplicate_dimension_types_dry_run_widgets_to_check.json'))).to eq list
    end
  end
end
# rubocop:enable RSpec/DescribeClass
