# frozen_string_literal: true

require 'rails_helper'
require_relative '../../fixtures/sample_data'

RSpec.describe DecidimImporter::TemplateCreator do
  before do
    settings = AppConfiguration.instance.settings
    settings['core']['locales'] = ['fr-FR']
    AppConfiguration.instance.update!(settings: settings)
  end

  it 'imports a user whose locale the organization does not offer, in the primary locale' do
    rows = DecidimImporter::SampleData.all
    rows[:organization] = [{ 'default_locale' => 'fr', 'available_locales' => '["fr"]' }]
    rows[:users] = rows[:users].map { |row| row.merge('locale' => 'en') }

    described_class.new(rows).import

    expect(User.find_by!(unique_code: 'decidim-user-2').locale.to_s).to eq('fr-FR')
  end
end
