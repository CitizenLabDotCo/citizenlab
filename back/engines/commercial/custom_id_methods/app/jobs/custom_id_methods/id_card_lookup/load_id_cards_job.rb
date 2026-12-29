# frozen_string_literal: true

module CustomIdMethods::IdCardLookup
  class LoadIdCardsJob < ApplicationJob
    queue_as :default
    self.log_arguments = false

    def run(card_ids)
      card_ids.each do |card_id|
        IdCard.create(card_id: card_id) if card_id.present?
      end
    end
  end
end
