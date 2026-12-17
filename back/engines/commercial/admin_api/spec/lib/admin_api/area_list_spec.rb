# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::AreaList do
  it 'gives the areas in the order of the platform' do
    second = create(:area, title_multiloc: { 'en' => 'North' })
    first = create(:area, title_multiloc: { 'en' => 'South' })
    first.insert_at(0)

    expect(described_class.new.to_h).to eq(areas: [first, second].map(&:reload).map do |area|
      { id: area.id, title_multiloc: area.title_multiloc, ordering: area.ordering }
    end)
  end
end
