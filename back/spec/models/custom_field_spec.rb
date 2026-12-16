# frozen_string_literal: true

require 'rails_helper'

class TestVisitor < FieldVisitorService
  def visit_text(_field)
    'text from visitor'
  end

  def visit_number(_field)
    'number from visitor'
  end

  def visit_multiline_text(_field)
    'multiline_text from visitor'
  end

  def visit_html(_field)
    'html from visitor'
  end

  def visit_text_multiloc(_field)
    'text_multiloc from visitor'
  end

  def visit_multiline_text_multiloc(_field)
    'multiline_text_multiloc from visitor'
  end

  def visit_html_multiloc(_field)
    'html_multiloc from visitor'
  end

  def visit_select(_field)
    'select from visitor'
  end

  def visit_select_image(_field)
    'select_image from visitor'
  end

  def visit_multiselect(_field)
    'multiselect from visitor'
  end

  def visit_multiselect_image(_field)
    'multiselect_image from visitor'
  end

  def visit_checkbox(_field)
    'checkbox from visitor'
  end

  def visit_date(_field)
    'date from visitor'
  end

  def visit_files(_field)
    'files from visitor'
  end

  def visit_image_files(_field)
    'image_files from visitor'
  end

  def visit_point(_field)
    'point from visitor'
  end

  def visit_line(_field)
    'line from visitor'
  end

  def visit_polygon(_field)
    'polygon from visitor'
  end

  def visit_multipoint(_field)
    'multipoint from visitor'
  end

  def visit_linear_scale(_field)
    'linear_scale from visitor'
  end

  def visit_matrix_linear_scale(_field)
    'matrix_linear_scale from visitor'
  end

  def visit_rating(_field)
    'rating from visitor'
  end

  def visit_page(_field)
    'page from visitor'
  end

  def visit_topic_ids(_field)
    'topic_ids from visitor'
  end

  def visit_cosponsor_ids(_field)
    'cosponsor_ids from visitor'
  end

  def visit_file_upload(_field)
    'file_upload from visitor'
  end

  def visit_shapefile_upload(_field)
    'shapefile_upload from visitor'
  end

  def visit_ranking(_field)
    'ranking from visitor'
  end

  def visit_sentiment_linear_scale(_field)
    'sentiment_linear_scale from visitor'
  end
end

RSpec.describe CustomField do
  let(:field) { described_class.new input_type: 'not_important_for_this_test' }

  describe 'factories' do
    it 'create a valid matrix linear scale field' do
      field = create(:custom_field_matrix_linear_scale)

      expect(field).to be_valid
      expect(field.matrix_statements).to be_present
    end
  end

  describe '#input_type_strategy' do
    it 'has a strategy class for every INPUT_TYPE' do
      CustomField::INPUT_TYPES.each do |input_type|
        strategy_class_name = "InputTypeStrategy::#{input_type.camelize}"
        expect { strategy_class_name.constantize }.not_to raise_error,
          "Missing InputTypeStrategy class for '#{input_type}'. Expected #{strategy_class_name} to exist."
      end
    end

    it 'follows a change of input type' do
      field = create(:custom_field_point)
      expect(field.input_type_strategy).to be_a InputTypeStrategy::Point

      field.assign_attributes(CustomField::POINT_AS_MULTIPOINT_ATTRIBUTES)
      expect(field.input_type_strategy).to be_a InputTypeStrategy::Multipoint
      expect(field).to be_valid
    end

    it 'follows an input type written without the setter' do
      field = create(:custom_field_point)
      expect(field.input_type_strategy).to be_a InputTypeStrategy::Point

      field.update_columns(input_type: 'multipoint')
      expect(field.input_type_strategy).to be_a InputTypeStrategy::Multipoint
    end

    it 'fails on a field with no input type' do
      expect { described_class.new.input_type_strategy }.to raise_error(NoMethodError)
    end

    it 'follows the input type back on reload' do
      field = create(:custom_field_point)
      field.assign_attributes(CustomField::POINT_AS_MULTIPOINT_ATTRIBUTES)
      expect(field.input_type_strategy).to be_a InputTypeStrategy::Multipoint

      expect(field.reload.input_type_strategy).to be_a InputTypeStrategy::Point
    end
  end

  describe '#logic?' do
    it 'returns true when there is logic' do
      field.logic = { 'jumps' => [{ 'when' => { 'all' => [{ 'field' => 'some_field_id', 'op' => 'present' }] }, 'goto' => 'end' }] }
      expect(field.logic?).to be true

      field.logic = { 'next' => 'some_page_id' }
      expect(field.logic?).to be true
    end

    it 'returns false when there is no logic' do
      field.logic = nil
      expect(field.logic?).to be false

      field.logic = {}
      expect(field.logic?).to be false
    end
  end

  describe '#user_field_in_form?' do
    it 'returns true for fields with the user-field-in-form key prefix' do
      field = build(:custom_field, key: UserFieldsInFormService.prefix_key('gender'))
      expect(field.user_field_in_form?).to be true
    end

    it 'returns false for fields without the prefix' do
      expect(build(:custom_field, key: 'gender').user_field_in_form?).to be false
      expect(build(:custom_field, key: nil).user_field_in_form?).to be false
    end
  end

  describe '#logic' do
    let(:form) { create(:custom_form) }
    let!(:page1) { create(:custom_field_page, resource: form) }
    let!(:select) { create(:custom_field_select, :with_options, resource: form) }
    let!(:page2) { create(:custom_field_page, resource: form) }

    it 'reads the rows of the form' do
      store_logic(form, page1.id => { 'jumps' => [jump(select, :one_of, [select.options.first.id], goto: page2)], 'next' => page2.id })

      expect(described_class.find(page1.id).logic).to eq({ 'jumps' => [jump(select, :one_of, [select.options.first.id], goto: page2)], 'next' => page2.id })
    end

    it 'reads a jump to the end page as the end' do
      end_page = create(:custom_field_form_end_page, resource: form)

      store_logic(form, page1.id => { 'next' => end_page.id })

      expect(page1.reload.logic).to eq({ 'next' => 'end' })
    end

    it 'is not stored when assigned and saved' do
      store_logic(form, page1.id => { 'next' => page2.id })

      page1.logic = {}
      page1.save!

      expect(page1.logic).to eq({})
      expect(page1.reload.logic).to eq({ 'next' => page2.id })
    end

    it 'is copied with the field' do
      store_logic(form, page1.id => { 'next' => page2.id })

      expect(page1.reload.dup.logic).to eq({ 'next' => page2.id })
    end

    %w[multiselect multiselect_image].each do |input_type|
      it "keeps the jumps on a legacy #{input_type} field when the field is saved" do
        field = create(:custom_field, input_type: input_type, resource: form, created_at: Time.utc(2025, 6, 1))
        field.insert_at(2)
        option = create(:custom_field_option, custom_field: field)
        store_logic(form, page1.id => { 'jumps' => [jump(field, :contains_any, [option.id], goto: page2)] })

        field.reload.update!(title_multiloc: { 'en' => 'Changed' })

        expect(page1.reload.logic).to eq({ 'jumps' => [jump(field, :contains_any, [option.id], goto: page2)] })
      end
    end
  end

  describe 'enabled validation' do
    it 'is invalid for a disabled page' do
      page = build(:custom_field_page, enabled: false)
      expect(page).not_to be_valid
      expect(page.errors.details[:enabled]).to eq [{ error: :inclusion, value: false }]
    end

    it 'is invalid for a disabled end page' do
      expect(build(:custom_field_form_end_page, enabled: false)).not_to be_valid
    end

    it 'enables a page that does not say whether it is enabled' do
      page = build(:custom_field_page, enabled: nil)
      expect(page).to be_valid
      expect(page.enabled).to be true
    end

    it 'is valid for a disabled question' do
      expect(build(:custom_field_text, resource: create(:custom_form), enabled: false)).to be_valid
    end

    it 'does not let an existing page be disabled' do
      page = create(:custom_field_page)
      expect { page.update!(enabled: false) }.to raise_error(ActiveRecord::RecordInvalid)
      expect(page.reload.enabled).to be true
    end
  end

  describe 'page_layout validation' do
    context 'for page custom_field' do
      let(:page_custom_field) { build(:custom_field_page) }

      it 'is valid when the page_layout is a valid value' do
        page_custom_field.page_layout = 'default'
        expect(page_custom_field.valid?).to be true

        page_custom_field.page_layout = 'map'
        expect(page_custom_field.valid?).to be true
      end

      it 'is invalid when the page_layout is an invalid value' do
        page_custom_field.page_layout = 'invalid_value'
        expect(page_custom_field.valid?).to be false
      end

      it 'is invalid when the page_layout is nil' do
        page_custom_field.page_layout = nil
        expect(page_custom_field.valid?).to be false
      end
    end

    context 'for non-page custom_field' do
      let(:custom_field) { build(:custom_field) }

      it 'is valid when the page_layout is nil' do
        custom_field.page_layout = nil
        expect(custom_field.valid?).to be true
      end

      it 'is invalid when the page_layout is not nil' do
        custom_field.page_layout = 'default'
        expect(custom_field.valid?).to be false
      end
    end
  end

  describe 'title_multiloc validation' do
    let(:form) { create(:custom_form) }

    it 'happens when the field is not a page' do
      non_page_field = described_class.new(
        resource: form,
        input_type: 'text',
        key: 'field_key',
        title_multiloc: { 'en' => '' }
      )
      expect(non_page_field.valid?).to be false
      expect(non_page_field.errors.details).to eq({ title_multiloc: [{ error: :blank }] })

      non_page_field.title_multiloc = {}
      expect(non_page_field.valid?).to be false
      expect(non_page_field.errors.details).to eq({ title_multiloc: [{ error: :blank }, { error: :blank }] })

      non_page_field.title_multiloc = nil
      expect(non_page_field.valid?).to be false
      expect(non_page_field.errors.details).to eq({ title_multiloc: [{ error: :blank }, { error: 'is not a translation hash' }] })

      non_page_field.title_multiloc = { 'en' => 'Here is the title' }
      expect(non_page_field.valid?).to be true
    end

    it 'does not happen when the field is a page' do
      page_field = described_class.new(
        resource: form,
        input_type: 'page',
        page_layout: 'default',
        key: 'field_key',
        title_multiloc: { 'en' => '' }
      )
      expect(page_field.valid?).to be true

      page_field.title_multiloc = {}
      expect(page_field.valid?).to be true

      page_field.title_multiloc = nil
      expect(page_field.valid?).to be true
    end
  end

  context 'hooks' do
    it 'generates a key on creation, if not specified' do
      cf = create(:custom_field, key: nil)
      expect(cf.key).to be_present
    end

    describe 'saving a custom field without title_multiloc' do
      it 'produces validation errors on the key and the title_multiloc' do
        form = create(:custom_form)
        field = described_class.new resource: form, input_type: 'text', title_multiloc: {}
        expect(field.save).to be false
        expect(field.errors.details).to eq({
          key: [
            { error: :blank },
            { error: :invalid, value: nil }
          ],
          title_multiloc: [
            { error: :blank },
            { error: :blank }
          ]
        })
      end
    end

    it 'generates unique keys in the resource_type scope, if not specified' do
      cf1 = create(:custom_field)
      cf2 = create(:custom_field)
      cf3 = create(:custom_field)
      expect([cf1, cf2, cf3].map(&:key).uniq).to match [cf1, cf2, cf3].map(&:key)
    end

    it 'generates a key made of non-Latin letters of title' do
      cf = create(:custom_field, key: nil, title_multiloc: { 'ar-SA': 'abbaالرئيسية' })
      expect(cf.key[0..-5]).to eq('abba')
    end

    it 'generates a key appended with a random 3 character value' do
      cf = create(:custom_field, key: nil, title_multiloc: { 'ar-SA': 'abbaالرئيسية' })
      expect(cf.key[-4..]).to match(/[0-9a-z]{3}/)
    end

    it 'generates a present key from non-Latin title' do
      cf = create(:custom_field, key: nil, title_multiloc: { 'ar-SA': 'الرئيسية' })
      expect(cf.key).to be_present
    end

    it 'generates a key from the title with its markup already stripped' do
      cf = create(:custom_field, key: nil, title_multiloc: { 'en' => '<b>Age</b>' })
      expect(cf.key).to start_with 'age_'
    end

    it 'generates a key from a title carrying a payload without keeping any of it' do
      cf = create(:custom_field, key: nil, title_multiloc: { 'en' => '<img src=x onerror=alert(1)>hi' })
      expect(cf.key).to start_with 'hi_'
    end
  end

  context 'when domicile field is created' do
    before { create_list(:area, 2) }

    let(:domicile_field) { create(:custom_field_domicile) }

    it 'creates custom field options from areas', :aggregate_failures do
      expect(domicile_field.options.count).to eq(Area.count + 1)
      expect(domicile_field.options.take(Area.count).pluck(:id, :ordering, :title_multiloc))
        .to match_array(Area.pluck(:custom_field_option_id, :ordering, :title_multiloc))

      # 'somewhere else' option should be the last.
      expect(domicile_field.options.last.area).to be_nil
    end

    describe 'ordered_transformed_options' do
      it 'returns the ordered domicile options with keys and titles from areas' do
        options = domicile_field.ordered_transformed_options
        expect(options.pluck(:key)).to eq(Area.order(:ordering).pluck(:id) + ['outside'])
        expect(options.last.title_multiloc['en']).to eq 'Somewhere else'
      end
    end
  end

  it_behaves_like 'a sanitized html_multiloc', factory: :custom_field
  it_behaves_like 'a plain text multiloc', factory: :custom_field
  it_behaves_like 'a plain text multiloc', factory: :custom_field, attribute: :page_button_label_multiloc
  it_behaves_like 'a plain text multiloc', factory: :custom_field, attribute: :linear_scale_label_1_multiloc
  it_behaves_like 'a plain text multiloc', factory: :custom_field, attribute: :linear_scale_label_11_multiloc

  describe 'description sanitizer' do
    it 'does not sanitize allowed tags in the description' do
      description_multiloc = { 'en' => <<-DESC
      <h2> This is fine ! </h2>
      <h3> Everything is fine ! </h3>
      <ul>
        <li> <strong> strong </strong> </li>
        <li> <em> emphasis </em> </li>
        <li> <i> alternate </i> </li>
      </ul>
      <ol>
        <li> <u> unarticulated </u> </li>
        <li> <b> bold </b> </li>
        <li> <a href="https://www.example.com" rel="nofollow"> link </a> </li>
      </ol>
      DESC
      }

      custom_field = create(:custom_field, description_multiloc: description_multiloc)
      expect(custom_field.description_multiloc).to eq(description_multiloc)
    end

    # Admins put the editor's button in some stored descriptions.
    it 'keeps a button' do
      description = '<p><a class="custom-button" href="https://www.example.com" rel="nofollow">Go</a></p>'
      custom_field = create(:custom_field, description_multiloc: { 'en' => description })

      expect(custom_field.description_multiloc['en']).to eq description
    end
  end

  describe '#accept' do
    let(:visitor) { TestVisitor.new }

    described_class::INPUT_TYPES.each do |input_type|
      context "for a #{input_type} field" do
        subject(:field) { build(:custom_field, input_type: input_type) }

        it 'returns the value returned by the visitor' do
          expect(field.accept(visitor)).to eq "#{input_type} from visitor"
        end
      end
    end

    context 'for an unsupported field type' do
      subject(:field) { build(:custom_field, input_type: 'unsupported') }

      it 'raises an error' do
        expect { field.accept(visitor) }.to raise_error 'Unsupported input type: unsupported'
      end
    end
  end

  describe 'title_multiloc behaviour for ideation page 1' do
    it 'returns a title containing the current ideation/budget phase input term if there is a current phase' do
      project = create(:project_with_current_phase, current_phase_attrs: { input_term: 'question' })
      resource = build(:custom_form, participation_context: project)
      ignored_title = { en: 'anything' }
      page = described_class.new(
        resource: resource,
        input_type: 'page',
        code: 'title_page',
        title_multiloc: ignored_title
      )
      expected_english_title = 'What is your question?'
      expect(page.title_multiloc['en']).to eq expected_english_title
    end

    it 'returns a title that mentions the issue term, not the comment term, when the input term is issue' do
      # The spec fixtures override this key, so read the shipped en.yml only.
      allow(I18n.config).to receive_messages(
        load_path: [Rails.root.join('config/locales/en.yml').to_s],
        backend: I18n::Backend::Simple.new
      )

      project = create(:project_with_current_phase, current_phase_attrs: { input_term: 'issue' })
      resource = build(:custom_form, participation_context: project)
      page = described_class.new(
        resource: resource,
        input_type: 'page',
        code: 'title_page',
        title_multiloc: { en: 'anything' }
      )
      expect(page.title_multiloc['en']).to eq 'What is your issue?'
    end

    it 'reads the issue term title from the renumbered key and the other terms from the title key' do
      issue_page = described_class.new(resource: build(:custom_form), input_type: 'page', code: 'title_page')
      issue_page.define_singleton_method(:input_term) { 'issue' }
      idea_page = described_class.new(resource: build(:custom_form), input_type: 'page', code: 'title_page')
      idea_page.define_singleton_method(:input_term) { 'idea' }

      allow(MultilocService).to receive(:new).and_return(multiloc_service = instance_double(MultilocService, i18n_to_multiloc: {}))
      issue_page.title_multiloc
      idea_page.title_multiloc

      expect(multiloc_service).to have_received(:i18n_to_multiloc).with('custom_forms.categories.main_content.issue.title1')
      expect(multiloc_service).to have_received(:i18n_to_multiloc).with('custom_forms.categories.main_content.idea.title')
    end

    it 'returns a title that names its own input term, for every input term' do
      allow(I18n.config).to receive_messages(
        load_path: [Rails.root.join('config/locales/en.yml').to_s],
        backend: I18n::Backend::Simple.new
      )

      titles = Phase::INPUT_TERMS.index_with do |input_term|
        project = create(:project_with_current_phase, current_phase_attrs: { input_term: input_term })
        resource = build(:custom_form, participation_context: project)
        page = described_class.new(resource: resource, input_type: 'page', code: 'title_page', title_multiloc: { en: 'anything' })
        page.title_multiloc['en']
      end

      expect(titles).to eq(Phase::INPUT_TERMS.index_with { |input_term| "What is your #{input_term}?" })
    end

    it 'returns a title containing the last phase input term if there is not a current ideation/budget phase' do
      project = create(:project_with_future_phases)
      project.phases.last.update! input_term: 'contribution'
      resource = build(:custom_form, participation_context: project)

      ignored_title = { en: 'anything' }
      page = described_class.new(
        resource: resource,
        input_type: 'page',
        code: 'title_page',
        title_multiloc: ignored_title
      )
      expected_english_title = 'What is your contribution?'
      expect(page.title_multiloc['en']).to eq expected_english_title
    end
  end

  describe 'answers_visible_to' do
    it 'defaults to moderators' do
      field = create(:custom_field, :for_custom_form)
      expect(field.answers_visible_to_moderators?).to be true
    end

    it 'can be set to public' do
      field = create(:custom_field, :for_custom_form, answers_visible_to: 'public')
      expect(field.reload.answers_visible_to_public?).to be true
    end

    it 'rejects unknown values' do
      field = build(:custom_field, :for_custom_form, answers_visible_to: 'everyone')
      expect(field).to be_invalid
      expect(field.errors.details[:answers_visible_to]).to include(error: :inclusion, value: 'everyone')
    end

    it 'must be public for a built-in input field' do
      field = build(:default_input_field, answers_visible_to: 'moderators')
      expect(field).to be_invalid
      expect(field.errors.details[:answers_visible_to]).to include(error: :inclusion, value: 'moderators')
    end

    it 'must be moderators for a registration field' do
      field = build(:custom_field, :for_registration, answers_visible_to: 'public')
      expect(field).to be_invalid
      expect(field.errors.details[:answers_visible_to]).to include(error: :inclusion, value: 'public')
    end

    it 'must be moderators for a page' do
      field = build(:custom_field_page, :for_custom_form, answers_visible_to: 'public')
      expect(field).to be_invalid
      expect(field.errors.details[:answers_visible_to]).to include(error: :inclusion, value: 'public')
    end
  end

  describe 'show_as_filter' do
    it 'defaults to false' do
      field = create(:custom_field_select, :for_custom_form)
      expect(field.show_as_filter).to be false
    end

    it 'can be set for a public choice question' do
      field = create(:custom_field_select, :for_custom_form, answers_visible_to: 'public', show_as_filter: true)
      expect(field.reload.show_as_filter).to be true
    end

    it 'cannot be set for a private choice question' do
      field = build(:custom_field_select, :for_custom_form, answers_visible_to: 'moderators', show_as_filter: true)
      expect(field).to be_invalid
      expect(field.errors.details[:show_as_filter]).to include(error: :inclusion)
    end

    it 'cannot be set for a public text question' do
      field = build(:custom_field_text, :for_custom_form, answers_visible_to: 'public', show_as_filter: true)
      expect(field).to be_invalid
      expect(field.errors.details[:show_as_filter]).to include(error: :inclusion)
    end
  end

  describe 'maximum_select_count' do
    let(:field) { create(:custom_field_multiselect, :with_options) }

    it 'cannot be less than 0' do
      field.maximum_select_count = -1
      expect(field.valid?).to be false
    end
  end

  describe 'minimum_select_count' do
    let(:field) { create(:custom_field_multiselect, :with_options) }

    it 'cannot be less than 0' do
      field.minimum_select_count = -1
      expect(field.valid?).to be false
    end
  end

  describe 'topic_ids field with select counts' do
    let(:project) { create(:single_phase_native_survey_project) }
    let(:custom_form) { create(:custom_form, participation_context: project.phases.first) }
    let(:field) { create(:custom_field, resource: custom_form, input_type: 'topic_ids', select_count_enabled: true) }

    it 'accepts valid minimum_select_count' do
      field.minimum_select_count = 2
      expect(field.valid?).to be true
    end

    it 'accepts valid maximum_select_count' do
      field.maximum_select_count = 5
      expect(field.valid?).to be true
    end

    it 'cannot have minimum_select_count less than 0' do
      field.minimum_select_count = -1
      expect(field.valid?).to be false
    end

    it 'cannot have maximum_select_count less than 0' do
      field.maximum_select_count = -1
      expect(field.valid?).to be false
    end

    it 'supports select_count_enabled flag' do
      field.select_count_enabled = true
      field.minimum_select_count = 1
      field.maximum_select_count = 3
      expect(field.valid?).to be true
    end

    it 'cannot have maximum_select_count less than minimum_select_count' do
      field.minimum_select_count = 5
      field.maximum_select_count = 3
      expect(field.valid?).to be false
      expect(field.errors[:maximum_select_count]).to be_present
    end

    it 'can have maximum_select_count equal to minimum_select_count' do
      field.minimum_select_count = 3
      field.maximum_select_count = 3
      expect(field.valid?).to be true
    end

    context 'when select_count_enabled is false' do
      before { field.select_count_enabled = false }

      it 'cannot set minimum_select_count' do
        field.minimum_select_count = 2
        expect(field.valid?).to be false
        expect(field.errors[:minimum_select_count]).to be_present
      end

      it 'cannot set maximum_select_count' do
        field.maximum_select_count = 5
        expect(field.valid?).to be false
        expect(field.errors[:maximum_select_count]).to be_present
      end

      it 'is valid when both counts are nil' do
        field.minimum_select_count = nil
        field.maximum_select_count = nil
        expect(field.valid?).to be true
      end
    end
  end

  describe 'multipoint field with pin counts' do
    let(:project) { create(:single_phase_native_survey_project) }
    let(:custom_form) { create(:custom_form, participation_context: project.phases.first) }
    let(:field) { create(:custom_field_multipoint, resource: custom_form, select_count_enabled: true) }

    it 'supports select counts' do
      expect(field.supports_select_count?).to be true
    end

    it 'accepts a minimum and maximum number of pins' do
      field.minimum_select_count = 2
      field.maximum_select_count = 5
      expect(field.valid?).to be true
    end

    it 'cannot have maximum_select_count less than minimum_select_count' do
      field.minimum_select_count = 5
      field.maximum_select_count = 3
      expect(field.valid?).to be false
      expect(field.errors[:maximum_select_count]).to be_present
    end

    it 'cannot have minimum_select_count less than 0' do
      field.minimum_select_count = -1
      expect(field.valid?).to be false
    end

    context 'when select_count_enabled is false' do
      before { field.select_count_enabled = false }

      it 'cannot set the pin counts' do
        field.minimum_select_count = 2
        expect(field.valid?).to be false
        expect(field.errors[:minimum_select_count]).to be_present
      end
    end
  end

  describe '#other_option_text_field' do
    let(:field) { create(:custom_field_multiselect, :with_options, key: 'select_field') }

    it 'returns a text field when the field has an other option' do
      create(:custom_field_option, custom_field: field, key: 'other', other: true, title_multiloc: { en: 'Something else', 'fr-FR': 'Quelque chose' })
      other_option_text_field = field.other_option_text_field
      expect(other_option_text_field).not_to be_nil
      expect(other_option_text_field.key).to eq 'select_field_other'
      expect(other_option_text_field.input_type).to eq 'text'
      expect(other_option_text_field.title_multiloc['en']).to eq 'Type your answer'
      expect(other_option_text_field.title_multiloc['fr-FR']).to eq 'Tapez votre réponse'
    end

    it 'returns different text field when the field is returned for printing' do
      create(:custom_field_option, custom_field: field, key: 'other', other: true, title_multiloc: { en: 'Something else', 'fr-FR': 'Quelque chose' })
      other_option_text_field = field.other_option_text_field(print_version: true)
      expect(other_option_text_field).not_to be_nil
      expect(other_option_text_field.key).to eq 'select_field_other'
      expect(other_option_text_field.input_type).to eq 'text'
      expect(other_option_text_field.title_multiloc['en']).to eq "If 'Something else', please specify"
      expect(other_option_text_field.title_multiloc['fr-FR']).to eq "Si 'Quelque chose', veuillez préciser"
    end

    it 'returns nil otherwise' do
      expect(field.other_option_text_field).to be_nil
    end
  end

  describe '#nth_linear_scale_multiloc' do
    let(:field) do
      create(
        :custom_field_linear_scale,
        linear_scale_label_3_multiloc: { en: 'I am label 3 multiloc' },
        linear_scale_label_7_multiloc: { en: 'I am label 7 multiloc' }
      )
    end

    it 'returns the nth linear scale label multiloc' do
      expect(field.nth_linear_scale_multiloc(3)).to eq({ 'en' => 'I am label 3 multiloc' })
      expect(field.nth_linear_scale_multiloc(7)).to eq({ 'en' => 'I am label 7 multiloc' })
    end
  end

  describe '#average_rankings' do
    let!(:custom_form) { create(:custom_form) }
    let!(:field) { create(:custom_field_ranking, resource: custom_form) }
    let!(:option1) { create(:custom_field_option, custom_field: field, key: 'by_foot') }
    let!(:option2) { create(:custom_field_option, custom_field: field, key: 'by_bike') }
    let!(:option3) { create(:custom_field_option, custom_field: field, key: 'by_train') }
    let!(:option4) { create(:custom_field_option, custom_field: field, key: 'by_horse') }

    def create_idea(ranking = nil)
      answers = ranking ? [build(:custom_field_answer, key: field.key, value: ranking, custom_field: field)] : []
      create(:idea, project: custom_form.participation_context, custom_field_answers: answers)
    end

    it 'calculates average rankings for field options' do
      create_idea(%w[by_bike by_horse by_train by_foot])
      create_idea(%w[by_train by_bike by_foot by_horse])
      create_idea
      create_idea(%w[by_horse by_foot by_train by_bike])
      create_idea(%w[by_bike by_foot by_train by_horse])
      excluded_idea = create_idea(%w[by_bike by_horse by_foot by_train])

      expect(field.average_rankings(Idea.where.not(id: [excluded_idea.id]))).to eq({
        'by_bike' => 2,
        'by_foot' => 2.75,
        'by_train' => 2.5,
        'by_horse' => 2.75
      })
    end
  end

  describe '#rankings_counts' do
    let!(:field) { create(:custom_field_ranking) }
    let!(:option1) { create(:custom_field_option, custom_field: field, key: 'by_foot') }
    let!(:option2) { create(:custom_field_option, custom_field: field, key: 'by_bike') }
    let!(:option3) { create(:custom_field_option, custom_field: field, key: 'by_train') }
    let!(:option4) { create(:custom_field_option, custom_field: field, key: 'by_horse') }

    def create_user(ranking = nil)
      answers = ranking ? [build(:custom_field_answer, key: field.key, value: ranking, custom_field: field)] : []
      create(:user, custom_field_answers: answers)
    end

    it 'returns ranking position counts for each option' do
      create_user(%w[by_bike by_horse by_train by_foot])
      create_user(%w[by_train by_bike by_foot by_horse])
      create_user
      create_user(%w[by_horse by_foot by_train by_bike])
      create_user(%w[by_bike by_foot by_train by_horse])
      excluded_user = create_user(%w[by_bike by_horse by_foot by_train])

      expect(field.rankings_counts(User.where.not(id: [excluded_user.id]))).to eq({
        'by_foot' => {
          1 => 0,
          2 => 2,
          3 => 1,
          4 => 1
        },
        'by_bike' => {
          1 => 2,
          2 => 1,
          3 => 0,
          4 => 1
        },
        'by_train' => {
          1 => 1,
          2 => 0,
          3 => 3,
          4 => 0
        },
        'by_horse' => {
          1 => 1,
          2 => 1,
          3 => 0,
          4 => 2
        }
      })
    end
  end

  describe 'question_category' do
    let(:form) { create(:custom_form, participation_context: TimelineService.new.current_phase(project)) }
    let(:field) { create(:custom_field, resource: form) }

    context 'community_monitor_survey project' do
      let(:project) { create(:community_monitor_project) }

      it 'can have an allowed category associated' do
        field.question_category = 'quality_of_life'
        expect(field).to be_valid
      end

      it 'cannot have a topic if it is not in the list of allowed topics' do
        field.question_category = 'monkeys'
        expect(field).not_to be_valid
        expect(field.errors.first.type).to eq :inclusion
      end

      it 'returns "other" if the question category is not set' do
        field.question_category = nil
        expect(field.question_category).to eq 'other'
      end

      it 'returns the multiloc for the question' do
        field.question_category = 'quality_of_life'
        expect(field.question_category_multiloc['en']).to eq 'Quality of life'
      end
    end

    context 'native_survey project' do
      let(:project) { create(:project_with_active_native_survey_phase) }

      it 'cannot have topics associated if the participation method does not allow it' do
        field.question_category = 'quality_of_life'
        expect(field).not_to be_valid
        expect(field.errors.first.type).to eq :present
      end

      it 'returns nil if the question category is not set' do
        field.question_category = nil
        expect(field.question_category).to be_nil
      end

      it 'returns nil for question_category_multiloc' do
        expect(field.question_category_multiloc).to be_nil
      end
    end
  end

  describe 'maximum' do
    context 'linear scale fields' do
      it 'is valid when maximum is between 2 & 11' do
        field = build(:custom_field_linear_scale, maximum: 5)
        expect(field).to be_valid
      end

      it 'is not valid when maximum is nil' do
        field = build(:custom_field_linear_scale, maximum: nil)
        expect(field).not_to be_valid
      end

      it 'is not valid when maximum is greater than 11' do
        field = build(:custom_field_linear_scale, maximum: 16)
        expect(field).not_to be_valid
      end
    end

    context 'other fields' do
      it 'is valid when maximum is nil' do
        field = build(:custom_field_multiselect, maximum: nil)
        expect(field).to be_valid
      end
    end
  end

  describe 'character limits' do
    let(:custom_field) { build(:custom_field, input_type: 'text') }

    context 'when input_type supports text' do
      it 'validates min_characters is greater than or equal to 0' do
        custom_field.min_characters = -1
        expect(custom_field).not_to be_valid
        expect(custom_field.errors[:min_characters]).to include('must be greater than or equal to 0')
      end

      it 'validates max_characters is greater than 0' do
        custom_field.max_characters = 0
        expect(custom_field).not_to be_valid
        expect(custom_field.errors[:max_characters]).to include('must be greater than 0')
      end

      it 'validates max_characters is greater than min_characters' do
        custom_field.min_characters = 10
        custom_field.max_characters = 5
        expect(custom_field).not_to be_valid
        expect(custom_field.errors[:max_characters]).to include('The maximum must be greater than the minimum.')
      end

      it 'allows valid character limits' do
        custom_field.min_characters = 5
        custom_field.max_characters = 100
        expect(custom_field).to be_valid
      end

      it 'allows nil character limits' do
        custom_field.min_characters = nil
        custom_field.max_characters = nil
        expect(custom_field).to be_valid
      end
    end

    context 'when input_type does not support text' do
      let(:custom_field) { build(:custom_field, input_type: 'select') }

      it 'does not validate character limits' do
        custom_field.min_characters = -1
        custom_field.max_characters = 0
        expect(custom_field).to be_valid
      end
    end
  end
end
