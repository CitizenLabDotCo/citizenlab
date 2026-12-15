# frozen_string_literal: true

require 'rails_helper'
require 'rubyXL'

describe XlsxService do
  let(:service) { described_class.new }

  def xlsx_to_array(xlsx, sheet_index: 0)
    workbook = RubyXL::Parser.parse_buffer(xlsx)
    worksheet = workbook[sheet_index]
    worksheet.map { |row| row.cells.map(&:value) }
  end

  describe 'generate_users_xlsx' do
    let(:users) { create_list(:user, 5) }
    let(:xlsx) { service.generate_users_xlsx(users, view_private_attributes: true) }
    let(:workbook) { RubyXL::Parser.parse_buffer(xlsx) }
    let(:worksheet) { workbook.worksheets[0] }

    it 'exports a valid excel file' do
      expect { workbook }.not_to raise_error
    end

    it 'contains a row for every user' do
      expect(worksheet.sheet_data.size).to eq(users.size + 1)
    end

    it 'contains extra columns for custom user fields' do
      domicile_field = create(:custom_field_domicile)
      custom_select = create(:custom_field_select, title_multiloc: { 'en' => 'Select' })
      custom_multiselect = create(:custom_field_multiselect, title_multiloc: { 'en' => 'Multiselect' })
      select_option = create(:custom_field_option, custom_field: custom_select, title_multiloc: { 'en' => 'Option 1' })
      multiselect_option = create(:custom_field_option, custom_field: custom_multiselect, title_multiloc: { 'en' => 'Option 2' })
      area = create(:area, title_multiloc: { 'en' => 'Center' })
      create(:custom_field_answer, answerable: users.first, custom_field: domicile_field, value: area.id)
      create(:custom_field_answer, answerable: users.first, custom_field: custom_select, value: select_option.key)
      create(:custom_field_answer, answerable: users.first, custom_field: custom_multiselect, value: [multiselect_option.key])
      users.first.custom_field_answers.reset

      custom_fields_headers = %w[domicile Select Multiselect]
      title_row = worksheet[0].cells.map(&:value)
      expect(title_row).to include(*custom_fields_headers)

      domicile_index = title_row.find_index 'domicile'
      select_index = title_row.find_index 'Select'
      multiselect_index = title_row.find_index 'Multiselect'
      expect([domicile_index, select_index, multiselect_index]).to all(be_present)
      user_rows = worksheet.map do |row|
        row.cells.map(&:value)
      end
      user_row = user_rows.find do |values|
        values.include? users.first.id
      end
      expect(
        [user_row[domicile_index], user_row[select_index], user_row[multiselect_index]]
      ).to eq ['Center', 'Option 1', 'Option 2']
    end

    describe 'sso_methods and verifications columns' do
      let(:id_methods) { [] }
      let(:title_row) { worksheet[0].cells.map(&:value) }

      before do
        configuration = AppConfiguration.instance
        configuration.settings['id_config'] = { allowed: true, enabled: true, id_methods: id_methods }
        configuration.save!
      end

      context 'when both sso and verification methods are configured' do
        let(:id_methods) { [{ name: 'google' }, { name: 'cow' }] }

        it 'lists the methods of every user, deduped and sorted alphabetically' do
          user = users.first
          create(:identity, user: user, provider: 'google')
          create(:identity, user: user, provider: 'facebook')
          create(:identity, user: user, provider: 'google')
          create(:verification, user: user, method_name: 'id_card_lookup')
          create(:verification, user: user, method_name: 'cow')
          create(:verification, user: user, method_name: 'bogus', active: false)

          sso_index = title_row.find_index 'sso_methods'
          verifications_index = title_row.find_index 'verifications'
          user_row = worksheet.map { |row| row.cells.map(&:value) }.find { |values| values.include? user.id }

          expect([user_row[sso_index], user_row[verifications_index]]).to eq ['facebook, google', 'cow, id_card_lookup']
        end
      end

      context 'when only verification methods are configured' do
        let(:id_methods) { [{ name: 'cow' }] }

        it 'omits the sso_methods column' do
          expect(title_row).not_to include 'sso_methods'
          expect(title_row).to include 'verifications'
        end
      end

      context 'when no id methods are configured' do
        it 'omits both columns' do
          expect(title_row).not_to include 'sso_methods'
          expect(title_row).not_to include 'verifications'
        end
      end
    end

    it 'includes hidden custom fields' do
      create(:custom_field, hidden: true, title_multiloc: { 'en' => 'Hidden field' })
      headers = worksheet[0].cells.map(&:value)
      field_idx = headers.find_index 'Hidden field'
      expect(field_idx).to be_present
    end

    it 'handles duplicate user custom field titles' do
      select1 = create(:custom_field_select, title_multiloc: { 'en' => 'gender' })
      select2 = create(:custom_field_select, title_multiloc: { 'en' => 'gender' })
      option1 = create(:custom_field_option, custom_field: select1, title_multiloc: { 'en' => 'Option 1' })
      option2 = create(:custom_field_option, custom_field: select2, title_multiloc: { 'en' => 'Option 2' })

      create(:custom_field_answer, answerable: users.first, custom_field: select1, value: option1.key)
      create(:custom_field_answer, answerable: users.first, custom_field: select2, value: option2.key)

      title_row = worksheet[0].cells.map(&:value)
      expect(title_row).to include('gender (1)', 'gender (2)')
      expect(title_row).not_to include('gender')

      column1 = title_row.find_index 'gender (1)'
      column2 = title_row.find_index 'gender (2)'
      user_rows = worksheet.map { |row| row.cells.map(&:value) }
      user_row = user_rows.find { |values| values.include? users.first.id }
      expect([user_row[column1], user_row[column2]]).to eq ['Option 1', 'Option 2']
    end

    describe do
      let(:xlsx) { service.generate_users_xlsx(users, view_private_attributes: false) }

      it 'hides private attributes' do
        custom_field = create(:custom_field, enabled: false)
        expect(worksheet[0].cells.map(&:value)).not_to include 'id'
        expect(worksheet[0].cells.map(&:value)).not_to include 'email'
        expect(worksheet[0].cells.map(&:value)).not_to include 'first_name'
        expect(worksheet[0].cells.map(&:value)).not_to include 'last_name'
        expect(worksheet[0].cells.map(&:value)).to include custom_field.title_multiloc['en']
      end
    end
  end

  describe 'generate_ideas_xlsx' do
    let(:ideas) do
      create_list(:idea, 5).tap do |ideas|
        ideas.first.author.destroy! # should be able to handle ideas without author
        ideas.first.reload
        ideas.last.update!(anonymous: true) # should be able to handle anonymous authors
        ideas.last.reload
      end
    end
    let(:xlsx) { service.generate_ideas_xlsx(ideas, view_private_attributes: true) }
    let(:workbook) { RubyXL::Parser.parse_buffer(xlsx) }
    let(:worksheet) { workbook.worksheets[0] }

    it 'exports a valid excel file' do
      expect { workbook }.not_to raise_error
    end

    it 'contains a row for every idea' do
      expect(worksheet.sheet_data.size).to eq(ideas.size + 1)
    end

    it 'contains "Anonymous" as the author name for anonymously posted ideas' do
      I18n.load_path += Dir[Rails.root.join('spec/fixtures/locales/*.yml')]
      expect(worksheet[5].cells.map(&:value)[3]).to eq('Anonymous')
    end

    describe do
      let(:xlsx) { service.generate_ideas_xlsx(ideas, view_private_attributes: false) }

      it 'hides private attributes' do
        custom_field = create(:custom_field, enabled: false)
        expect(worksheet[0].cells.map(&:value)).not_to include 'author_email'
        expect(worksheet[0].cells.map(&:value)).not_to include 'author_name'
        expect(worksheet[0].cells.map(&:value)).not_to include 'assignee'
        expect(worksheet[0].cells.map(&:value)).not_to include 'assignee_email'
        expect(worksheet[0].cells.map(&:value)).to include custom_field.title_multiloc['en']
      end
    end

    describe 'cosponsorship' do
      it 'does not contain the cosponsors by default' do
        expect(worksheet[0].cells.map(&:value)).not_to include 'cosponsors'
      end

      it 'contains the cosponsors if with_cosponsors is set to true' do
        cosponsorship = create(:cosponsorship, idea: ideas.first)

        xlsx = service.generate_ideas_xlsx(ideas, with_cosponsors: true)
        workbook = RubyXL::Parser.parse_buffer(xlsx)
        worksheet = workbook.worksheets[0]

        expect(worksheet[0].cells.map(&:value)).to include 'cosponsors'
        expect(worksheet[1].cells.map(&:value)).to include(cosponsorship.user.full_name)
      end
    end

    describe 'default columns' do
      it 'includes all expected default columns in export' do
        headers = worksheet[0].cells.map(&:value)

        expect(headers).to include(
          'id',
          'title',
          'description',
          'author_name',
          'author_email',
          'author_id',
          'published_at',
          'submitted_at',
          'comments',
          'likes',
          'dislikes',
          'unsure',
          'url',
          'project',
          'topics',
          'status',
          'latitude',
          'longitude',
          'location_description',
          'proposed_budget',
          'assignee',
          'assignee_email',
          'attachments'
        )
      end
    end

    describe 'participation location columns' do
      let(:tracked_idea) { ideas.second }
      let(:headers) { worksheet[0].cells.map(&:value) }
      let(:city_of_row) { ->(row) { worksheet[row].cells.map(&:value)[headers.index('Participant city')] } }

      before do
        SettingsService.new.activate_feature!('participation_location_tracking')
        tracked_idea.project.update!(track_participation_location: true)
        create(:participation_location, trackable: tracked_idea, city: 'Brussels')
        create(:participation_location, trackable: ideas.third, city: 'Ghent')
      end

      it 'are the last columns, filled in only for ideas of projects that track location' do
        expect(headers.last).to eq 'Participant longitude'
        expect(city_of_row.call(2)).to eq 'Brussels'
        expect(city_of_row.call(3)).to be_blank
      end

      describe 'without private attributes' do
        let(:xlsx) { service.generate_ideas_xlsx(ideas, view_private_attributes: false) }

        it 'are left out' do
          expect(headers).not_to include('Participant city')
        end
      end

      it 'are left out when no exported project tracks location' do
        tracked_idea.project.update!(track_participation_location: false)
        expect(headers).not_to include('Participant city')
      end

      it 'are followed by the device columns when the project tracks the device' do
        SettingsService.new.activate_feature!('participation_device_tracking')
        tracked_idea.project.update!(track_participation_device: true)
        create(:participation_device, trackable: tracked_idea, browser_name: 'Safari')

        expect(headers.last).to eq 'Participant operating system'
        expect(worksheet[2].cells.map(&:value)[headers.index('Participant browser')]).to eq 'Safari'
      end
    end
  end

  describe 'generate_comments_xlsx' do
    let(:comments) { create_list(:comment, 5, idea: create(:idea)) }
    let(:xlsx) { service.generate_comments_xlsx(comments) }
    let(:workbook) { RubyXL::Parser.parse_buffer(xlsx) }
    let(:worksheet) { workbook.worksheets[0] }

    it 'exports a valid excel file' do
      expect { workbook }.not_to raise_error
    end

    it 'contains a row for every comment' do
      expect(worksheet.sheet_data.size).to eq(comments.size + 1)
      expect(worksheet[comments.size].cells.map(&:value)[worksheet[0].cells.map(&:value).index('project')]).to eq comments.last.idea.project.title_multiloc.values.first
    end

    describe do
      let(:xlsx) { service.generate_comments_xlsx(comments, view_private_attributes: false) }

      it 'hides private attributes' do
        custom_field = create(:custom_field, enabled: false)
        expect(worksheet[0].cells.map(&:value)).not_to include 'author_id'
        expect(worksheet[0].cells.map(&:value)).not_to include 'author_email'
        expect(worksheet[0].cells.map(&:value)).not_to include 'author_name'
        expect(worksheet[0].cells.map(&:value)).to include custom_field.title_multiloc['en']
      end
    end

    describe 'participation location columns' do
      let(:project) { comments.first.idea.project }
      let(:xlsx) { service.generate_comments_xlsx(comments, view_private_attributes: true) }
      let(:location_headers) do
        ['Participant country', 'Participant region', 'Participant city', 'Participant latitude', 'Participant longitude']
      end
      let(:headers) { worksheet[0].cells.map(&:value) }
      let(:city_of_row) { ->(row) { worksheet[row].cells.map(&:value)[headers.index('Participant city')] } }

      before do
        SettingsService.new.activate_feature!('participation_location_tracking')
        SettingsService.new.activate_feature!('participation_device_tracking')
        project.update!(track_participation_location: true, track_participation_device: true)
        create(:participation_location, trackable: comments.first, city: 'Brussels')
      end

      it 'come last, followed by the device columns, filled from the recorded location' do
        expect(headers.last(9)).to eq [
          *location_headers,
          'Participant device ID', 'Participant device type', 'Participant browser', 'Participant operating system'
        ]
        expect(city_of_row.call(1)).to eq 'Brussels'
      end

      it 'write coordinates as numbers, negative ones included' do
        create(:participation_location, trackable: comments.second, latitude: BigDecimal('40.7128'), longitude: BigDecimal('-74.006'))
        row = worksheet[2].cells.map(&:value)

        expect(row[headers.index('Participant latitude')]).to eq 40.7128
        expect(row[headers.index('Participant longitude')]).to eq(-74.006)
      end

      it 'are blank for an anonymous comment, device included' do
        create(:participation_device, trackable: comments.first)
        comments.first.update!(anonymous: true)
        device_id = worksheet[1].cells.map(&:value)[headers.index('Participant device ID')]

        expect(city_of_row.call(1)).to be_blank
        expect(device_id).to be_blank
      end

      describe 'when the device feature is off' do
        before { SettingsService.new.deactivate_feature!('participation_device_tracking') }

        it 'keep the location but leave out the device' do
          expect(headers.last(location_headers.size)).to eq location_headers
          expect(headers).not_to include('Participant device ID')
        end
      end

      describe 'with comments from several projects' do
        let(:other_comment) { create(:comment) }
        let(:xlsx) { service.generate_comments_xlsx([*comments, other_comment], view_private_attributes: true) }

        it 'are filled in only for comments of projects that track location, device included' do
          create(:participation_location, trackable: other_comment, city: 'Ghent')
          create(:participation_device, trackable: comments.first, browser_name: 'Safari')
          create(:participation_device, trackable: other_comment, browser_name: 'Firefox')
          browser_of_row = ->(row) { worksheet[row].cells.map(&:value)[headers.index('Participant browser')] }

          expect(city_of_row.call(1)).to eq 'Brussels'
          expect(city_of_row.call(comments.size + 1)).to be_blank
          expect(browser_of_row.call(1)).to eq 'Safari'
          expect(browser_of_row.call(comments.size + 1)).to be_blank
        end
      end

      describe 'when private attributes are left out of exports' do
        before do
          config = AppConfiguration.instance
          config.settings['core']['private_attributes_in_export'] = false
          config.save!
        end

        it 'are left out, device included' do
          expect(headers).not_to include(*location_headers, 'Participant device ID')
        end
      end

      describe 'when the project does not track location' do
        before { project.update!(track_participation_location: false) }

        it 'are left out' do
          expect(headers).not_to include(*location_headers)
        end
      end

      describe 'without private attributes' do
        let(:xlsx) { service.generate_comments_xlsx(comments, view_private_attributes: false) }

        it 'are left out' do
          expect(headers).not_to include(*location_headers)
        end
      end
    end
  end

  describe 'generate_invites_xlsx' do
    let(:invites) { create_list(:invite, 2) }
    let(:xlsx) { service.generate_invites_xlsx(invites) }
    let(:workbook) { RubyXL::Parser.parse_buffer(xlsx) }
    let(:worksheet) { workbook.worksheets[0] }

    it 'exports a valid excel file' do
      expect { workbook }.not_to raise_error
    end

    it 'contains a row for every invite' do
      expect(worksheet.sheet_data.size).to eq(invites.size + 1)
    end

    describe do
      let(:xlsx) { service.generate_invites_xlsx(invites, view_private_attributes: false) }

      it 'hides private attributes' do
        expect(worksheet[0].cells.map(&:value)).not_to include 'email'
      end
    end
  end

  describe 'hash_to_xlsx' do
    let(:hash_array) do
      [
        { 'a' => 1, 'b' => 'two' },
        { 'a' => 2, 'b' => 'three', 'c' => 'fiesta' },
        { 'b' => 'four', 'c' => 'party' },
        { 'f' => 'fête' },
        {}
      ]
    end
    let(:xlsx) { service.hash_array_to_xlsx(hash_array) }
    let(:workbook) { RubyXL::Parser.parse_buffer(xlsx) }
    let(:worksheet) { workbook.worksheets[0] }

    it 'correctly converts a hash array to a xlsx stream' do
      expect(worksheet[0].cells.map(&:value)).to match %w[a b c f]
      expect(worksheet[2].cells.map(&:value)).to match [2, 'three', 'fiesta', nil]
    end

    it 'can convert a hash array with duplicate column names' do
      hash_array = [
        { 'a' => 'value a', 'b' => 'value b', 'b__2' => 'value b__2' }
      ]
      xlsx = service.hash_array_to_xlsx(hash_array)
      workbook = RubyXL::Parser.parse_buffer(xlsx)
      worksheet = workbook.worksheets[0]
      expect(worksheet[0].cells.map(&:value)).to match %w[a b b]
      expect(worksheet[1].cells.map(&:value)).to match ['value a', 'value b', 'value b__2']
    end
  end

  describe 'xlsx_to_hash_array' do
    let(:hash_array) do
      [
        { 'a' => 1, 'b' => 'two' },
        { 'a' => 2, 'b' => 'three', 'c' => 'fiesta' },
        { 'b' => 'four', 'c' => 'party' },
        { 'f' => 'fête' },
        {}
      ]
    end

    let(:xlsx) { service.hash_array_to_xlsx(hash_array) }
    let(:round_trip_hash_array) { service.xlsx_to_hash_array(xlsx) }

    it 'correctly converts an xlsx to a hash array' do
      expect(round_trip_hash_array).to eq hash_array
    end

    it 'can convert duplicate field titles' do
      xlsx_file = Rails.root.join('spec/fixtures/example.xlsx').binread
      xlsx_hash_array = service.xlsx_to_hash_array(xlsx_file)
      expect(xlsx_hash_array[0].keys).to include 'Duplicate field', 'Duplicate field__2'
      expect(xlsx_hash_array[0]['Duplicate field']).to eq 'Duplicate field value 1'
      expect(xlsx_hash_array[0]['Duplicate field__2']).to eq 'Duplicate field value 2'
    end

    context 'with rich_text_columns' do
      let(:rich_xlsx) do
        package = Axlsx::Package.new
        package.workbook.add_worksheet do |sheet|
          sheet.add_row %w[Description Other]
          description_rich = Axlsx::RichText.new
          description_rich.add_run 'hello ', b: true
          description_rich.add_run 'world & people', i: true
          other_rich = Axlsx::RichText.new
          other_rich.add_run 'stay ', b: true
          other_rich.add_run 'plain'
          sheet.add_row [description_rich, other_rich]
        end
        package.to_stream.string
      end

      it 'returns HTML for cells in rich_text_columns when runs are present' do
        result = service.xlsx_to_hash_array(rich_xlsx, rich_text_columns: ['Description'])
        expect(result.first['Description']).to eq '<strong>hello </strong><em>world &amp; people</em>'
      end

      it 'leaves columns outside rich_text_columns as plain text even if formatted' do
        result = service.xlsx_to_hash_array(rich_xlsx, rich_text_columns: ['Description'])
        expect(result.first['Other']).to eq 'stay plain'
      end

      it 'returns plain text when rich_text_columns is not passed' do
        result = service.xlsx_to_hash_array(rich_xlsx)
        expect(result.first['Description']).to eq 'hello world & people'
        expect(result.first['Other']).to eq 'stay plain'
      end

      it 'falls back to plain text when the cell already contains HTML tags' do
        package = Axlsx::Package.new
        package.workbook.add_worksheet do |sheet|
          sheet.add_row ['Description']
          rich = Axlsx::RichText.new
          rich.add_run '<p>already ', b: true
          rich.add_run 'html</p>', i: true
          sheet.add_row [rich]
        end
        xlsx = package.to_stream.string
        result = service.xlsx_to_hash_array(xlsx, rich_text_columns: ['Description'])
        expect(result.first['Description']).to eq '<p>already html</p>'
      end
    end
  end

  describe '#xlsx_from_rows' do
    let(:rows) do
      [
        %w[col1 col2],
        ['a', 1],
        ['b', 0]
      ]
    end

    it 'converts a list of rows to an xlsx stream' do
      xlsx = service.xlsx_from_rows(rows)
      parsed_rows = xlsx_to_array(xlsx)
      expect(rows).to eq(parsed_rows)
    end
  end

  describe '#xlsx_from_columns' do
    let(:columns) do
      {
        col1: %w[a b],
        col2: [1, 0]
      }
    end

    let(:expected_rows) do
      [
        %w[col1 col2],
        ['a', 1],
        ['b', 0]
      ]
    end

    it 'converts a list of columns to an xlsx stream' do
      xlsx = service.xlsx_from_columns(columns)
      parsed_rows = xlsx_to_array(xlsx)
      expect(expected_rows).to eq(parsed_rows)
    end
  end
end
