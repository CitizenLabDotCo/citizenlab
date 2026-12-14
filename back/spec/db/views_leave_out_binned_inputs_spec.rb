# frozen_string_literal: true

require 'rails_helper'

# Inputs in the deleted bin (ideas.deleted_at) are gone for everything but the
# bin, and so is the activity on them. The Idea default scope does that for
# Ruby code, but database views read the tables directly. This spec reads every
# view in the database and fails when one reads ideas, or the activity on them,
# without leaving the bin out. Fix the view, or add it to an allow-list below
# with the reason.
RSpec.describe 'Database views and the deleted bin' do # rubocop:disable RSpec/DescribeClass
  # Views that read ideas without the bin filter.
  let(:ideas_allowed) do
    {
      'idea_trending_infos' => 'One row per idea, only ever joined to ideas through the Idea default scope.',
      'reporting_community_monitor_scores' => 'Built on reporting_input_question_answers, which leaves the bin out.'
    }
  end

  # Views that read the activity on ideas (view.table) without joining ideas to
  # leave the bin out.
  let(:activity_allowed) do
    {
      'analytics_build_feedbacks.official_feedbacks' => 'Only read joined to analytics_fact_posts, which leaves the bin out.',
      'reporting_contributions.baskets_ideas' => 'Inputs in a voting phase never go to the bin (Idea#binnable?).',
      'reporting_input_votes.baskets_ideas' => 'Inputs in a voting phase never go to the bin (Idea#binnable?).'
    }
  end

  let(:views) do
    ActiveRecord::Base.connection.select_rows(<<~SQL.squish).to_h
      SELECT viewname, definition FROM pg_views WHERE schemaname = current_schema()
    SQL
  end

  let(:activity_tables) { %w[comments reactions official_feedbacks baskets_ideas] }
  let(:keywords) { %w[on where join left right inner full cross group order union limit using window having] }

  # Each SELECT of a UNION is checked on its own, so a filter in one part
  # doesn't cover the ideas read in another.
  def parts(definition)
    definition.split(/\bUNION(?:\s+ALL)?\b/i)
  end

  def reads?(sql, table)
    sql.match?(/\b(?:FROM|JOIN)[\s(]+(?:\w+\.)?#{table}\b/i)
  end

  # The names ideas is read under: its alias, or ideas itself.
  def ideas_aliases(sql)
    sql.scan(/\b(?:FROM|JOIN)[\s(]+(?:\w+\.)?ideas\b(?:\s+(?:AS\s+)?(\w+))?/i).map do |(name)|
      name.nil? || keywords.include?(name.downcase) ? 'ideas' : name
    end.uniq
  end

  def unfiltered_ideas(definition)
    parts(definition).flat_map do |part|
      ideas_aliases(part).reject { |name| part.match?(/\b#{name}\.deleted_at IS NULL/i) }
    end.uniq
  end

  # The activity tables read in a part that doesn't join ideas, as view.table.
  def unfiltered_activity(name, definition)
    parts(definition).reject { |part| reads?(part, 'ideas') }.flat_map do |part|
      activity_tables.select { |table| reads?(part, table) }.map { |table| "#{name}.#{table}" }
    end.uniq
  end

  it 'leave out the inputs in the bin wherever they read ideas' do
    offending = views.filter_map do |name, definition|
      next if ideas_allowed.key?(name)

      unfiltered = unfiltered_ideas(definition)
      "#{name} (#{unfiltered.join(', ')})" if unfiltered.any?
    end

    expect(offending).to be_empty, <<~MSG
      These views read ideas without `<alias>.deleted_at IS NULL`: #{offending.join('; ')}.
      Leave the inputs in the bin out, or add the view to ideas_allowed with the reason.
    MSG
  end

  it 'leave out the activity on inputs in the bin' do
    offending = views.flat_map { |name, definition| unfiltered_activity(name, definition) } - activity_allowed.keys

    expect(offending).to be_empty, <<~MSG
      These views read comments, reactions, official feedback or votes without joining ideas
      to leave the bin out: #{offending.join(', ')}.
      Join ideas with `deleted_at IS NULL`, or add the view and table to activity_allowed with the reason.
    MSG
  end

  it 'keep the allow-lists current' do
    stale_ideas = ideas_allowed.keys.reject { |name| views.key?(name) && unfiltered_ideas(views[name]).any? }
    found_activity = views.flat_map { |name, definition| unfiltered_activity(name, definition) }

    expect(stale_ideas + (activity_allowed.keys - found_activity)).to be_empty
  end
end
