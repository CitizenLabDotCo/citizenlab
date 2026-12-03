# frozen_string_literal: true

class AddChannelsToPhases < ActiveRecord::Migration[7.1]
  def change
    # The channels a phase takes inputs from besides the platform. All on, so
    # nothing a phase offers today goes away.
    add_column :phases, :channels, :jsonb, default: %w[paper spreadsheet email whatsapp audio sms], null: false
  end
end
