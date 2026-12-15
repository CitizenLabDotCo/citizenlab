# frozen_string_literal: true

# Named `*_spec.ignore.rb`, like the other specs here, so the default RSpec run
# skips it. Run it explicitly with:
#
#   bundle exec rspec spec/migrations/20261202100000_add_channel_to_ideas_spec.ignore.rb

require 'rails_helper'
require Rails.root.join('db/migrate/20261202100000_add_channel_to_ideas')

RSpec.describe AddChannelToIdeas do
  subject(:migration) { described_class.new }

  # Leave the schema as the rest of the suite expects it, whatever happens.
  after do
    migration.migrate(:up) unless ActiveRecord::Base.connection.column_exists?(:ideas, :channel)
    Idea.reset_column_information
  end

  def imported_idea(import_type)
    idea = create(:idea)
    create(:idea_import, idea: idea, file: create(:idea_import_file, import_type: import_type))
    idea
  end

  it 'gives imported inputs the channel of their file and leaves the rest online' do
    paper = imported_idea('pdf')
    spreadsheet = imported_idea('xlsx')
    unknown_file = imported_idea('docx')
    without_file = create(:idea).tap { |idea| create(:idea_import, idea: idea, file: nil) }
    online = create(:idea)

    migration.migrate(:down)
    migration.migrate(:up)
    Idea.reset_column_information

    expect(Idea.where(id: [paper, spreadsheet, unknown_file, without_file, online]).pluck(:id, :channel)).to contain_exactly(
      [paper.id, 'paper'],
      [spreadsheet.id, 'spreadsheet'],
      [unknown_file.id, 'online'],
      [without_file.id, 'online'],
      [online.id, 'online']
    )
  end
end
