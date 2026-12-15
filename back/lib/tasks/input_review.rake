# frozen_string_literal: true

namespace :input_review do
  # Development only: four made-up messages to try the review queue with, as
  # if they came in by WhatsApp, voicemail, email and a WhatsApp group.
  # Usage: rake 'input_review:seed_examples[<survey phase id>]'
  desc 'Add example review items to a survey phase of the localhost tenant'
  task :seed_examples, [:phase_id] => :environment do |_task, args|
    abort 'Only for development.' if !Rails.env.development?

    Tenant.find_by!(host: 'localhost').switch do
      phase = Phase.find(args[:phase_id])

      examples = [
        {
          channel: 'whatsapp', kind: 'structured', from_label: '+31 6 1234 4417', received_at: 4.days.ago,
          raw_text: <<~TEXT.strip
            Hi! I cycle to work every day, it takes me 20 minutes. Honestly I'm not very happy with the neighbourhood lately, maybe a 2 out of 5. The city should fix the roads, there are holes everywhere on my route. In one word: noisy.
          TEXT
        },
        {
          channel: 'audio', kind: 'structured', from_label: 'Voicemail, 0:48', received_at: 3.days.ago,
          raw_text: <<~TEXT.strip
            "Yes hello, this is about the survey. I'm 78 and I take the bus, I don't drive any more. I'd say I'm fairly happy here, three I suppose. But the park near the station is not safe at night, please put more lights there."
          TEXT
        },
        {
          channel: 'email', kind: 'structured', from_label: 'h.jansen@mail.nl', received_at: 2.days.ago,
          raw_text: <<~TEXT.strip
            Dear council, I could not open the online form on my phone so here are my answers. 1) by car 2) parks and safety 3) 4 4) friendly 5) Please keep the playground by the school open in the evenings. Kind regards.
          TEXT
        },
        {
          channel: 'whatsapp', kind: 'group_chat', from_label: 'Group: Riverside parents', received_at: 1.day.ago,
          raw_text: <<~TEXT.strip
            Anna: the playground is way too hot in summer
            Mo: +1 and the toilets in the park are always closed
            Anna: we should ask for shade sails
            Jess: and a water fountain!!
          TEXT
        }
      ]

      examples.each do |attributes|
        item = InputReviewItem.create!(phase:, **attributes)
        InputReviewAIJob.perform_later(item)
      end
      puts "Added #{examples.size} review items to phase #{phase.id}."
    end
  end
end
