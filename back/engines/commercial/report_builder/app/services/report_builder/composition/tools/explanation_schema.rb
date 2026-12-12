# frozen_string_literal: true

module ReportBuilder
  module Composition
    module Tools
      # The three parts of a chart's Data tab, so a chart answers the questions an
      # admin asks of it in the order they ask them.
      #
      # Shared by authoring and editing: an edit that changes what is counted
      # replaces the whole explanation rather than one part of it.
      module ExplanationSchema
        SCHEMA = {
          type: 'object',
          description: 'What this chart counts, for the admin checking whether it says what ' \
                       'they think it says. That admin runs projects and has never seen a ' \
                       'database: use the words the platform uses (ideas, comments, votes, ' \
                       'survey responses, people), one or two short sentences a part. It ' \
                       'must describe the query as it is.',
          properties: {
            included: {
              type: 'string',
              description: 'What is in the chart: the thing being counted, the period it ' \
                           'covers, and how it is grouped. For example: "Each bar counts the ' \
                           'ideas posted in that phase."'
            },
            calculation: {
              type: 'string',
              description: 'How the number is arrived at: whether one counted thing is a ' \
                           'person or an action, what a share is a share of, and who or what ' \
                           'is left out. For example: "75 people answered. Each could pick ' \
                           'more than one option, so the bars add up to more than 75."'
            },
            caveat: {
              type: 'string',
              description: 'The one thing that would make an admin read this chart wrongly, in ' \
                           'a single sentence, about this chart only. Not a finding and not a ' \
                           'remark about other data. Leave it out when there is nothing to ' \
                           'single out.'
            }
          },
          required: %w[included calculation]
        }.freeze
      end
    end
  end
end
