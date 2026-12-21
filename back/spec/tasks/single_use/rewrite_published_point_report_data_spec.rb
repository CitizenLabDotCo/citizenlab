# frozen_string_literal: true

require 'rails_helper'

# rubocop:disable RSpec/DescribeClass
describe 'single_use:rewrite_published_point_report_data' do
  let(:task) { Rake::Task['single_use:rewrite_published_point_report_data'] }
  let(:shared_attributes) do
    {
      'question' => { 'en' => 'Where should the new bench go?' },
      'customFieldId' => SecureRandom.uuid,
      'mapConfigId' => SecureRandom.uuid,
      'totalResponseCount' => 3,
      'questionResponseCount' => 2
    }
  end
  let(:point_data) do
    shared_attributes.merge(
      'inputType' => 'point',
      'pointResponses' => [
        { 'answer' => { 'type' => 'Point', 'coordinates' => [4.35, 50.85] } },
        { 'answer' => { 'type' => 'Point', 'coordinates' => [4.36, 50.86] } }
      ]
    )
  end
  let(:multipoint_data) do
    shared_attributes.merge(
      'inputType' => 'multipoint',
      'multipointResponses' => [
        { 'answer' => { 'type' => 'MultiPoint', 'coordinates' => [[4.35, 50.85]] } },
        { 'answer' => { 'type' => 'MultiPoint', 'coordinates' => [[4.36, 50.86]] } }
      ]
    )
  end

  def publish(data)
    create(:published_graph_data_unit, data: data, updated_at: 1.year.ago)
  end

  before { load_rake_tasks_if_not_loaded }

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it 'changes nothing in a dry run, and reports what it would change' do
    unit = publish(point_data)

    expect { task.invoke }
      .to not_change { unit.reload.data }
      .and output(/Changes: 1 \(not written — dry run\).*Reports: 1, widgets: 1, responses: 2/m).to_stdout
  end

  it 'rewrites the results to the multipoint format, keeping the rest of the widget and its date' do
    unit = publish(point_data)

    expect { task.invoke('execute') }
      .to not_change { unit.reload.updated_at }
      .and output.to_stdout

    expect(unit.reload.data).to eq multipoint_data
  end

  it 'reports counts only' do
    publish(point_data)

    expect { task.invoke('execute') }.to output.to_stdout

    report = File.read('rewrite_published_point_report_data.json')
    expect(report).not_to include('50.85')
  end

  it 'leaves widgets of other types alone' do
    multipoint = publish(multipoint_data)
    other = create(:published_graph_data_unit)

    expect { task.invoke('execute') }
      .to not_change { multipoint.reload.data }
      .and not_change { other.reload.data }
      .and output(/Nothing to do/).to_stdout
  end

  it 'keeps an altitude and the other keys of a response' do
    response = { 'answer' => { 'type' => 'Point', 'coordinates' => [4.35, 50.85, 12.0] }, 'extra' => 'kept' }
    unit = publish(point_data.merge('pointResponses' => [response]))

    expect { task.invoke('execute') }.to output.to_stdout

    expect(unit.reload.data['multipointResponses']).to eq [
      { 'answer' => { 'type' => 'MultiPoint', 'coordinates' => [[4.35, 50.85, 12.0]] }, 'extra' => 'kept' }
    ]
  end

  it 'rewrites a widget without responses' do
    unit = publish(point_data.merge('pointResponses' => []))

    expect { task.invoke('execute') }.to output(/Reports: 1, widgets: 1, responses: 0/).to_stdout

    expect(unit.reload.data).to eq multipoint_data.merge('multipointResponses' => [])
  end

  context 'when a response is not a Point with a valid position' do
    where(:response) do
      [
        [{ 'answer' => { 'type' => 'Point' } }],
        [{ 'answer' => { 'type' => 'Point', 'coordinates' => [4.35] } }],
        [{ 'answer' => { 'type' => 'MultiPoint', 'coordinates' => [[4.35, 50.85]] } }],
        [{ 'answer' => 'not a location' }],
        [nil],
        [[4.35, 50.85]]
      ]
    end

    with_them do
      it 'reports the widget with the expected message and leaves it as it is' do
        data = point_data.merge('pointResponses' => [response])
        unit = publish(data)

        expect { task.invoke('execute') }.to output(/Errors: 1/).to_stdout

        expect(unit.reload.data).to eq data
        errors = JSON.parse(File.read('rewrite_published_point_report_data.json'))['errors']
        expect(errors.pluck('error')).to eq ['not rewritten: the responses are not all Points with a valid position']
      end
    end
  end

  it 'does not count a widget deleted before its write' do
    unit = publish(point_data)
    # Delete the row just before the write, as republishing the report would.
    allow_any_instance_of(ReportBuilder::PublishedGraphDataUnit).to receive(:update_column).and_wrap_original do |original, *args|
      ReportBuilder::PublishedGraphDataUnit.where(id: original.receiver.id).delete_all
      original.call(*args)
    end

    expect { task.invoke('execute') }
      .to output(/Errors: 1.*Reports: 0, widgets: 0, responses: 0/m).to_stdout
    expect(ReportBuilder::PublishedGraphDataUnit.exists?(unit.id)).to be false
  end

  it 'finds nothing to do on a second run' do
    publish(point_data)
    expect { task.invoke('execute') }.to output.to_stdout
    task.reenable

    expect { task.invoke('execute') }.to output(/Nothing to do/).to_stdout
  end
end
# rubocop:enable RSpec/DescribeClass
