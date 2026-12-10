# frozen_string_literal: true

require 'rails_helper'

describe RandomCustomFieldValuesService do
  subject(:service) { described_class.new }

  it 'answers every required field with a type-appropriate value' do
    select = create(:custom_field_select, :with_options, required: true)
    checkbox = create(:custom_field_checkbox, required: true)
    number = create(:custom_field_number, required: true, maximum: 10)

    values = service.generate([select, checkbox, number])

    expect(select.options.map(&:key)).to include(values[select.key])
    expect(values[checkbox.key]).to be_in([true, false])
    expect(values[number.key]).to be_between(1, 10)
  end

  it 'generates a birthyear for ages 18-80' do
    birthyear = create(:custom_field_birthyear, required: true)

    value = service.generate([birthyear])[birthyear.key]

    expect(value).to be_between(Time.zone.now.year - 80, Time.zone.now.year - 18)
  end

  it 'generates a domicile from the platform areas' do
    domicile = create(:custom_field_domicile, required: true)
    area = create(:area)

    value = service.generate([domicile])[domicile.key]

    expect(value).to be_in([area.id, 'outside'])
  end

  it 'generates several pins for a multipoint field' do
    multipoint = create(:custom_field_multipoint, required: true)

    value = service.generate([multipoint])[multipoint.key]

    expect(value['type']).to eq 'MultiPoint'
    expect(value['coordinates'].size).to be >= 2
    expect(value['coordinates']).to all(have_attributes(size: 2))
  end

  context 'when a multipoint field limits its pins' do
    where(:minimum, :maximum, :pin_count) do
      [
        [nil, 1, 1],
        [3, 3, 3],
        [5, nil, 5]
      ]
    end

    with_them do
      it 'keeps the pins within the limits' do
        multipoint = create(
          :custom_field_multipoint,
          required: true, select_count_enabled: true, minimum_select_count: minimum, maximum_select_count: maximum
        )

        value = service.generate([multipoint])[multipoint.key]

        expect(value['coordinates'].size).to eq pin_count
      end
    end
  end

  it 'gives no answer to a multipoint field that allows no pin' do
    multipoint = create(:custom_field_multipoint, required: true, select_count_enabled: true, maximum_select_count: 0)

    expect(service.generate([multipoint])).to eq({})
  end

  it 'skips pages and unsupported types' do
    page = create(:custom_field_page)
    file_upload = create(:custom_field_file_upload, required: true)

    expect(service.generate([page, file_upload])).to eq({})
  end
end
