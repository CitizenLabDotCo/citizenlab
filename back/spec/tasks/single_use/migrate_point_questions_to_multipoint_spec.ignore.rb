# frozen_string_literal: true

require 'rails_helper'

# rubocop:disable RSpec/DescribeClass
describe 'single_use:migrate_point_questions_to_multipoint' do
  let(:task) { Rake::Task['single_use:migrate_point_questions_to_multipoint'] }
  let(:form) { create(:custom_form) }
  let(:point) { { 'type' => 'Point', 'coordinates' => [4.35, 50.85] } }
  let(:multipoint) { { 'type' => 'MultiPoint', 'coordinates' => [[4.35, 50.85]] } }

  def answer(field, value, idea: create(:idea))
    create(:custom_field_answer, answerable: idea, custom_field: field, value: value)
  end

  before { load_rake_tasks_if_not_loaded }

  # TenantScript writes its report to the working directory, so run in a throwaway one.
  around do |example|
    Dir.mktmpdir { |dir| Dir.chdir(dir) { example.run } }
  end

  after { task.reenable }

  it 'changes nothing in a dry run, and reports what it would change' do
    field = create(:custom_field_point, resource: form)
    stored = answer(field, point)

    expect { task.invoke }
      .to not_change { field.reload.attributes }
      .and not_change { stored.reload.value }
      .and not_change { form.reload.fields_last_updated_at }
      .and output(/Changes: 1 \(not written — dry run\).*Questions converted: 1.*Answers rewritten: 1/m).to_stdout
  end

  it 'turns a point question into a multipoint question limited to one location' do
    field = create(:custom_field_point, resource: form)

    expect { task.invoke('execute') }
      .to change { form.reload.fields_last_updated_at }
      .and output.to_stdout

    expect(field.reload).to have_attributes(
      input_type: 'multipoint', select_count_enabled: true, maximum_select_count: 1, minimum_select_count: nil
    )
  end

  it 'rewrites the answers as MultiPoints, drafts included, and reports counts only' do
    field = create(:custom_field_point, resource: form)
    submitted = answer(field, point)
    draft = answer(field, point, idea: create(:idea, publication_status: 'draft'))

    expect { task.invoke('execute') }.to output(/Answers rewritten: 2, of which drafts: 1/).to_stdout

    expect([submitted.reload.value, draft.reload.value]).to eq [multipoint, multipoint]
    report = File.read('migrate_point_questions_to_multipoint.json')
    expect(report).not_to include('50.85')
  end

  it 'rewrites a Point left on a multipoint question, without touching the form' do
    field = create(:custom_field_multipoint, resource: form)
    stray = answer(field, point)
    kept = answer(field, multipoint)

    expect { task.invoke('execute') }
      .to not_change { form.reload.fields_last_updated_at }
      .and not_change { kept.reload.updated_at }
      .and output(/Questions converted: 0.*Answers rewritten: 1/m).to_stdout

    expect(stray.reload.value).to eq multipoint
  end

  it 'reports the answers to a point question that are not a location, and leaves them' do
    field = create(:custom_field_point, resource: form)
    other = answer(field, 'not a location')
    answer(field, multipoint)

    expect { task.invoke('execute') }.to output(/Errors: 1/).to_stdout

    errors = JSON.parse(File.read('migrate_point_questions_to_multipoint.json'))['errors']
    expect(errors.pluck('error')).to eq ['1 answers are not a location']
    expect(field.reload.input_type).to eq 'multipoint'
    expect(other.reload.value).to eq 'not a location'
  end

  it 'leaves a Point without a valid position, and reports it as not a location' do
    field = create(:custom_field_point, resource: form)
    broken = [
      { 'type' => 'Point' },
      { 'type' => 'Point', 'coordinates' => [4.35] },
      { 'type' => 'Point', 'coordinates' => %w[4.35 50.85] }
    ]
    stored = broken.map { |value| answer(field, value) }

    expect { task.invoke('execute') }.to output(/Errors: 1/).to_stdout

    errors = JSON.parse(File.read('migrate_point_questions_to_multipoint.json'))['errors']
    expect(errors.pluck('error')).to eq ['3 answers are not a location']
    expect(stored.map { |answer| answer.reload.value }).to eq broken
  end

  it "leaves the question's description as it is" do
    field = create(:custom_field_point, resource: form)
    # A bare URL, which the description sanitizer would turn into a link on save.
    field.update_column(:description_multiloc, { 'en' => '<p>See https://example.com</p>' })

    expect { task.invoke('execute') }
      .to not_change { field.reload.description_multiloc }
      .and output.to_stdout
  end

  it "leaves the form's print texts as they are" do
    create(:custom_field_point, resource: form)
    # A trailing empty paragraph, which the print text sanitizer would remove on save.
    form.update_column(:print_end_multiloc, { 'en' => '<p>Thank you</p><p></p>' })

    expect { task.invoke('execute') }
      .to not_change { form.reload.print_end_multiloc }
      .and change { form.reload.fields_last_updated_at }
      .and output.to_stdout
  end

  it 'does not count a form whose migration was rolled back' do
    field = create(:custom_field_point, resource: form)
    answer(field, point)
    answer(field, 'not a location')
    allow_any_instance_of(CustomForm).to receive(:update_columns).and_raise(ActiveRecord::ActiveRecordError, 'boom')

    expect { task.invoke('execute') }
      .to output(/Errors: 1.*Questions converted: 0.*Answers rewritten: 0/m).to_stdout

    errors = JSON.parse(File.read('migrate_point_questions_to_multipoint.json'))['errors']
    expect(errors.pluck('error')).to eq ['ActiveRecord::ActiveRecordError: boom']

    expect(field.reload.input_type).to eq 'point'
  end

  context 'when a question would not be valid once converted' do
    let!(:valid) { create(:custom_field_point, resource: form) }
    let!(:invalid) { create(:custom_field_point, resource: form).tap { |field| field.update_column(:code, 'not_a_code') } }

    it 'reports it in a dry run, without counting its form as a change' do
      expect { task.invoke }.to output(/Errors: 1.*Questions converted: 0/m).to_stdout
    end

    it 'leaves its whole form alone' do
      stored = answer(valid, point)

      expect { task.invoke('execute') }
        .to not_change { form.reload.fields_last_updated_at }
        .and output(/Errors: 1/).to_stdout

      errors = JSON.parse(File.read('migrate_point_questions_to_multipoint.json'))['errors']
      expect(errors.pluck('error')).to all start_with('not converted, form left as it is: ')
      expect([valid.reload.input_type, invalid.reload.input_type]).to eq %w[point point]
      expect(stored.reload.value).to eq point
    end
  end

  it 'finds nothing to do on a second run' do
    field = create(:custom_field_point, resource: form)
    answer(field, point)
    expect { task.invoke('execute') }.to output.to_stdout
    task.reenable

    expect { task.invoke('execute') }.to output(/Nothing to do/).to_stdout
  end
end
# rubocop:enable RSpec/DescribeClass
