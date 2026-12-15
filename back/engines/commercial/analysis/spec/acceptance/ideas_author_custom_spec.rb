# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Ideas' do
  before { header 'Content-Type', 'application/json' }

  let_it_be(:project) { create(:single_phase_ideation_project) }
  let_it_be(:gender) { create(:custom_field_gender, :with_options) }
  let_it_be(:domicile) { create(:custom_field_domicile) }
  let_it_be(:birthyear) { create(:custom_field_birthyear) }
  let_it_be(:area) { create(:area) }
  let_it_be(:other_area) { create(:area) }
  let_it_be(:domicile_keys) do
    Area.recreate_custom_field_options
    {
      area: area.reload.custom_field_option.key,
      other_area: other_area.reload.custom_field_option.key,
      somewhere_else: domicile.options.left_joins(:area).find_by(areas: { id: nil }).key
    }
  end

  let_it_be(:woman) do
    create(:user, custom_field_answers: [
      build(:custom_field_answer, custom_field: gender, value: 'female'),
      build(:custom_field_answer, custom_field: domicile, value: area.id),
      build(:custom_field_answer, custom_field: birthyear, value: 1980)
    ])
  end
  let_it_be(:man) do
    create(:user, custom_field_answers: [
      build(:custom_field_answer, custom_field: gender, value: 'male'),
      build(:custom_field_answer, custom_field: domicile, value: 'outside'),
      build(:custom_field_answer, custom_field: birthyear, value: 2000)
    ])
  end

  let_it_be(:by_woman) { create(:idea, project:, author: woman) }
  let_it_be(:by_man) { create(:idea, project:, author: man) }
  let_it_be(:by_no_answers) { create(:idea, project:, author: create(:user)) }
  let_it_be(:anonymous) { create(:idea, project:, author: woman, anonymous: true) }
  let_it_be(:authorless) { create(:idea, project:, author: nil) }
  let_it_be(:other_project) { create(:single_phase_ideation_project) }
  let_it_be(:other_project_idea) { create(:idea, project: other_project, phases: other_project.phases, author: woman) }

  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:project_ids) { [project.id] }
  let(:gender_param) { "author_custom_#{gender.id}" }

  get 'web_api/v1/ideas' do
    parameter :projects, 'Filter by projects (OR)', required: false

    example 'List the inputs by their author\'s answers for a moderator', document: false do
      header_token_for moderator

      do_request(projects: project_ids, gender_param => ['male', ''], "author_custom_#{birthyear.id}_to" => '2010')

      assert_status 200
      expect(response_data.pluck(:id)).to contain_exactly(by_man.id)
    end

    example 'List anonymous and authorless inputs under "No answer" for a moderator', document: false do
      header_token_for moderator

      do_request(projects: project_ids, gender_param => [''])

      assert_status 200
      expect(response_data.pluck(:id)).to contain_exactly(by_no_answers.id, anonymous.id, authorless.id)
    end

    example 'List an anonymous input under "No answer", not under its author\'s answer', document: false do
      header_token_for moderator

      do_request(projects: project_ids, gender_param => ['female'], "author_custom_#{domicile.id}" => [domicile_keys[:area]])

      assert_status 200
      expect(response_data.pluck(:id)).to contain_exactly(by_woman.id)
    end

    example 'List no inputs by their author\'s answers for a resident, whatever the value', document: false do
      header_token_for create(:user)

      ['female', 'male', 'nonexistent', ''].each do |value|
        do_request(projects: project_ids, gender_param => [value])

        assert_status 200
        expect(response_data).to eq []
      end
    end

    example 'Leave demographic data out of the response', document: false do
      header_token_for moderator

      do_request(projects: project_ids, gender_param => ['female'])

      assert_status 200
      # The links repeat the request's own params, so they are left out.
      expect(json_response_body.except(:links).to_json).not_to include('female', '1980', area.id)
    end

    example 'Ignore malformed values', document: false do
      header_token_for moderator

      do_request(projects: project_ids, gender_param => 'female', "author_custom_#{birthyear.id}_from" => 'x', 'author_custom_abc' => ['female'])

      assert_status 200
      expect(response_data.size).to eq 5
    end
  end

  get 'web_api/v1/ideas/filter_counts' do
    parameter :projects, 'Filter by projects (OR)', required: false

    example 'Count the inputs per gender and place of residence for a moderator', document: false do
      header_token_for moderator

      do_request(projects: project_ids, gender_param => ['female'])

      assert_status 200
      attributes = json_response_body.dig(:data, :attributes)
      expect(attributes[:author_custom_field_answers]).to eq({
        gender.id.to_sym => { male: 1, female: 1, unspecified: 0, _blank: 3 },
        domicile.id.to_sym => {
          domicile_keys[:area].to_sym => 0,
          domicile_keys[:other_area].to_sym => 0,
          domicile_keys[:somewhere_else].to_sym => 0,
          _blank: 0
        }.merge(domicile_keys[:area].to_sym => 1)
      })
      expect(attributes[:total]).to eq 1
    end

    example 'Count the inputs per gender for a moderator also when the gender field is disabled', document: false do
      gender.update!(enabled: false)
      header_token_for moderator

      do_request(projects: project_ids)

      assert_status 200
      counts = json_response_body.dig(:data, :attributes, :author_custom_field_answers)
      expect(counts[gender.id.to_sym]).to eq({ male: 1, female: 1, unspecified: 0, _blank: 3 })
    ensure
      gender.update!(enabled: true)
    end

    example 'Count anonymous and authorless inputs under "No answer", as the list does', document: false do
      header_token_for moderator

      do_request(projects: project_ids, gender_param => [''])

      assert_status 200
      attributes = json_response_body.dig(:data, :attributes)
      expect(attributes[:total]).to eq 3
      expect(attributes.dig(:author_custom_field_answers, gender.id.to_sym, :_blank)).to eq 3
      expect(attributes.dig(:author_custom_field_answers, domicile.id.to_sym)).to eq({
        domicile_keys[:area].to_sym => 0,
        domicile_keys[:other_area].to_sym => 0,
        domicile_keys[:somewhere_else].to_sym => 0,
        _blank: 3
      })
    end

    example 'Leave out the demographic counts and count nothing for a resident', document: false do
      header_token_for create(:user)

      do_request(projects: project_ids, gender_param => ['female'])

      assert_status 200
      attributes = json_response_body.dig(:data, :attributes)
      expect(attributes).not_to have_key(:author_custom_field_answers)
      expect(attributes[:total]).to eq 0
    end

    example 'Leave out the demographic counts for a moderator of another project, also with an author filter', document: false do
      header_token_for create(:project_moderator, projects: [other_project])

      do_request(projects: project_ids, gender_param => ['female'], "author_custom_#{birthyear.id}_from" => '1900')

      assert_status 200
      attributes = json_response_body.dig(:data, :attributes)
      expect(attributes).not_to have_key(:author_custom_field_answers)
      expect(attributes[:total]).to eq 0
    end

    example 'Leave out the demographic counts when they would include inputs of other projects', document: false do
      header_token_for moderator

      do_request

      assert_status 200
      expect(json_response_body.dig(:data, :attributes)).not_to have_key(:author_custom_field_answers)
    end
  end

  get 'web_api/v1/ideas/as_xlsx' do
    parameter :projects, 'Filter by projects (OR)', required: false

    example 'Export the inputs by their author\'s answers', document: false do
      header_token_for moderator

      do_request(projects: project_ids, "author_custom_#{domicile.id}" => [domicile_keys[:somewhere_else]])

      assert_status 200
      worksheet = RubyXL::Parser.parse_buffer(response_body).worksheets[0]
      expect(worksheet.count).to eq 2
    end
  end
end
