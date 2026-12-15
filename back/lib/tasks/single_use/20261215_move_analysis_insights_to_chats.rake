# frozen_string_literal: true

# Lists, and with 'execute' moves, the answered questions and summaries of the AI analysis screens
# into Ask AI, as read-only chats of their phase (Analysis::MoveInsightsToChatsService). Nothing is
# copied or deleted. A phase's chat list moves its own on the fly, so this task is mostly for a dry
# run report before a release. Insights without an answer yet, and those no phase fits, are left out
# and counted.
#
#     rake single_use:move_analysis_insights_to_chats                     # dry run, all tenants
#     rake 'single_use:move_analysis_insights_to_chats[execute]'          # move, all tenants
#     rake 'single_use:move_analysis_insights_to_chats[execute,foo.com]'  # move, one tenant
namespace :single_use do
  desc "Move the questions and summaries of the AI analysis screens into Ask AI chats. Dry run unless passed 'execute'."
  task :move_analysis_insights_to_chats, %i[execute host] => [:environment] do |_t, args|
    counts = Hash.new(0)

    # rubocop:disable Rails/Output
    summary = lambda do |_script|
      puts "   Questions: #{counts[:questions]}, summaries: #{counts[:summaries]}"
      puts "   Left out without an answer yet: #{counts[:unanswered]}, without a phase: #{counts[:no_phase]}"
    end
    # rubocop:enable Rails/Output

    TenantScript.run(
      'move_analysis_insights_to_chats',
      args: args,
      description: 'moving AI analysis questions and summaries into Ask AI chats',
      summary: summary
    ) do |tenant, script|
      service = Analysis::MoveInsightsToChatsService.new
      unanswered = service.unanswered.count

      result = service.move!(execute: script.execute?) do |insight, phase|
        script.reporter.add_create(
          'Analysis::Chat',
          { moved_from_insight_id: insight.id, phase_id: phase.id, insightable_type: insight.insightable_type },
          context: { tenant: tenant.host }
        )
      end

      counts[:questions] += result[:questions]
      counts[:summaries] += result[:summaries]
      counts[:unanswered] += unanswered
      counts[:no_phase] += result[:no_phase].size
      result[:no_phase].each do |insight_id|
        script.reporter.add_error('no phase fits the insight', context: { tenant: tenant.host, insight_id: insight_id })
      end

      # rubocop:disable Rails/Output
      puts "#{tenant.host}: #{result[:questions]} questions, #{result[:summaries]} summaries, " \
           "left out #{unanswered} without an answer and #{result[:no_phase].size} without a phase"
      # rubocop:enable Rails/Output
    end
  end
end
