# frozen_string_literal: true

require 'rails_helper'

describe IdeasFinder do
  describe 'author_custom_<field id> filters' do
    let_it_be(:project) { create(:single_phase_ideation_project) }
    let_it_be(:gender) { create(:custom_field_gender, :with_options) }
    let_it_be(:domicile) { create(:custom_field_domicile) }
    let_it_be(:birthyear) { create(:custom_field_birthyear) }
    let_it_be(:area) { create(:area) }
    let_it_be(:other_area) { create(:area) }
    let_it_be(:area_key) do
      Area.recreate_custom_field_options
      area.reload.custom_field_option.key
    end
    let_it_be(:somewhere_else_key) { domicile.options.left_joins(:area).find_by(areas: { id: nil }).key }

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
    let_it_be(:no_answers) { create(:user) }

    let_it_be(:by_woman) { create(:idea, project:, author: woman) }
    let_it_be(:by_man) { create(:idea, project:, author: man) }
    let_it_be(:by_no_answers) { create(:idea, project:, author: no_answers) }
    let_it_be(:anonymous) { create(:idea, project:, author: woman, anonymous: true) }
    let_it_be(:authorless) { create(:idea, project:, author: nil) }
    let_it_be(:other_project_idea) { create(:idea, project: create(:single_phase_ideation_project), author: woman) }

    let_it_be(:admin) { create(:admin) }
    let_it_be(:input_field) { create(:custom_field_select, :with_options, resource: create(:custom_form, participation_context: project)) }

    def find(params, user = admin)
      described_class.new({ projects: [project.id] }.merge(params), current_user: user).find_records
    end

    def ideas(*names)
      names.map { |name| public_send(name) }
    end

    describe 'matching' do
      using RSpec::Parameterized::TableSyntax

      where(:params, :expected) do
        ->(t) { { "author_custom_#{t.gender.id}" => ['female'] } }                                | %i[by_woman]
        ->(t) { { "author_custom_#{t.gender.id}" => %w[female male] } }                           | %i[by_woman by_man]
        ->(t) { { "author_custom_#{t.gender.id}" => [''] } }                                      | %i[by_no_answers anonymous authorless]
        ->(t) { { "author_custom_#{t.gender.id}" => [nil] } }                                     | %i[by_no_answers anonymous authorless]
        ->(t) { { "author_custom_#{t.gender.id}" => ['male', ''] } }                              | %i[by_man by_no_answers anonymous authorless]
        ->(t) { { "author_custom_#{t.gender.id}" => ['unspecified'] } }                           | %i[]
        ->(t) { { "author_custom_#{t.domicile.id}" => [t.area_key] } }                            | %i[by_woman]
        ->(t) { { "author_custom_#{t.domicile.id}" => [t.somewhere_else_key] } }                  | %i[by_man]
        ->(t) { { "author_custom_#{t.domicile.id}" => [t.area_key, ''] } }                        | %i[by_woman by_no_answers anonymous authorless]
        ->(t) { { "author_custom_#{t.domicile.id}" => [''] } }                                    | %i[by_no_answers anonymous authorless]
        ->(t) { { "author_custom_#{t.birthyear.id}_from" => '1990' } }                            | %i[by_man]
        ->(t) { { "author_custom_#{t.birthyear.id}_to" => '1990' } }                              | %i[by_woman]
        ->(t) { { "author_custom_#{t.birthyear.id}_from" => '1980', "author_custom_#{t.birthyear.id}_to" => '2000' } } | %i[by_woman by_man]
        ->(t) { { "author_custom_#{t.birthyear.id}" => [''] } }                                   | %i[by_no_answers anonymous authorless]
        ->(t) { { "author_custom_#{t.birthyear.id}" => ['2000'] } }                               | %i[by_man]
        ->(t) { { "author_custom_#{t.gender.id.upcase}" => ['female'] } }                         | %i[by_woman]
        ->(t) { { "author_custom_#{t.gender.id}" => ['female'], "author_custom_#{t.birthyear.id}_from" => 1990 } } | %i[]
        ->(t) { { "author_custom_#{t.gender.id}" => [''], "author_custom_#{t.birthyear.id}" => [''] } } | %i[by_no_answers anonymous authorless]
        ->(t) { { "author_custom_#{t.gender.id}" => [''], "author_custom_#{t.birthyear.id}_from" => 1900 } } | %i[]
      end

      with_them do
        it 'lists the inputs whose author answered so, and anonymous or authorless inputs only under "No answer"' do
          expect(find(params.call(self))).to match_array(ideas(*expected))
        end
      end
    end

    describe 'values that set no filter' do
      using RSpec::Parameterized::TableSyntax

      where(:params) do
        [
          [->(t) { { "author_custom_#{t.gender.id}" => 'female' } }],
          [->(t) { { "author_custom_#{t.gender.id}" => [] } }],
          [->(t) { { "author_custom_#{t.gender.id}" => [{ 'a' => 'female' }] } }],
          [->(t) { { "author_custom_#{t.gender.id}_from" => '1' } }],
          [->(t) { { "author_custom_#{t.birthyear.id}_from" => 'abc' } }],
          [->(t) { { "author_custom_#{t.birthyear.id}_to" => ['1990'] } }],
          [->(t) { { "author_custom_#{t.birthyear.id}" => ['1990; drop'] } }],
          [->(t) { { "author_custom_#{t.input_field.id}" => ['option1'] } }],
          [->(_) { { "author_custom_#{SecureRandom.uuid}" => ['female'] } }],
          [->(_) { { 'author_custom_abc' => ['female'] } }]
        ]
      end

      with_them do
        it 'lists every input' do
          expect(find(params.call(self))).to match_array(ideas(:by_woman, :by_man, :by_no_answers, :anonymous, :authorless))
        end
      end
    end

    describe 'a number field other than the year of birth' do
      let_it_be(:household) { create(:custom_field_number, key: 'household') }
      let_it_be(:by_decimal_answer) do
        author = create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: household, value: 2.5)])
        create(:idea, project:, author:)
      end

      it 'ignores exact values, as they are compared as integers and a decimal answer would fail' do
        records = find("author_custom_#{household.id}" => ['2'])

        expect(records.to_a).to match_array(ideas(:by_woman, :by_man, :by_no_answers, :anonymous, :authorless, :by_decimal_answer))
      end

      it 'filters on bounds and on "No answer"' do
        expect(find("author_custom_#{household.id}_from" => '2').to_a).to eq [by_decimal_answer]
        expect(find("author_custom_#{household.id}" => ['']).to_a).to match_array(ideas(:by_woman, :by_man, :by_no_answers, :anonymous, :authorless))
      end

      it 'still filters the year of birth on exact values' do
        expect(find("author_custom_#{birthyear.id}" => ['2000']).to_a).to eq [by_man]
      end
    end

    describe 'who may filter' do
      let(:params) { { "author_custom_#{gender.id}" => ['female'] } }

      it 'filters for a moderator of the project' do
        expect(find(params, create(:project_moderator, projects: [project]))).to eq [by_woman]
      end

      it 'only filters the inputs of the projects the user moderates' do
        moderator = create(:project_moderator, projects: [project])

        result = described_class.new(params, current_user: moderator).find_records

        expect(result).to eq [by_woman]
        expect(described_class.new(params, current_user: admin).find_records).to contain_exactly(by_woman, other_project_idea)
      end

      it 'lists nothing for anyone else, whatever the value' do
        [create(:project_moderator), create(:user), nil].each do |user|
          expect(find(params, user)).to be_empty
          expect(find({ "author_custom_#{gender.id}" => ['male'] }, user)).to be_empty
          expect(find({ "author_custom_#{gender.id}" => ['nonexistent'] }, user)).to be_empty
          expect(find({ "author_custom_#{gender.id}" => [''] }, user)).to be_empty
        end
      end
    end

    describe 'anonymous inputs' do
      let(:gender_param) { "author_custom_#{gender.id}" }

      it 'are stored without their author, so no answer of the author can match them' do
        expect(anonymous.reload.author_id).to be_nil
        expect(anonymous.author_hash).to be_present
      end

      it 'are listed under "No answer", never under their author\'s answers' do
        expect(find(gender_param => ['female'])).to eq [by_woman]
        expect(find(gender_param => ['female', ''])).to include(anonymous)
        expect(find("author_custom_#{domicile.id}" => [area_key])).to eq [by_woman]
        expect(find("author_custom_#{birthyear.id}_to" => '1990')).to eq [by_woman]
        expect(find("author_custom_#{birthyear.id}" => ['1980'])).to eq [by_woman]
      end

      it 'are never listed under their author\'s answers, also with an author id stored on them' do
        with_author_id = create(:idea, project:, author: woman)
        with_author_id.update_columns(anonymous: true)

        expect(find(gender_param => ['female'])).to eq [by_woman]
        expect(find("author_custom_#{domicile.id}" => [area_key])).to eq [by_woman]
        expect(find("author_custom_#{birthyear.id}_from" => '1970')).to contain_exactly(by_woman, by_man)
        expect(find(gender_param => [''])).to include(with_author_id)
      end
    end

    it 'lists the inputs with one query' do
      params = {
        "author_custom_#{gender.id}" => ['female', ''],
        "author_custom_#{domicile.id}" => [area_key],
        "author_custom_#{birthyear.id}_from" => '1970'
      }
      records = find(params)

      expect { records.load }.not_to exceed_query_limit(1)
      expect(records).to eq [by_woman]
    end
  end
end
