# frozen_string_literal: true

module Analysis
  # The auto-insights of a phase's Insights. For each auto tag of the project
  # and each answer to a demographic question of the phase, it counts the
  # ideas, likes, dislikes or participants that people with that answer give
  # the ideas with that tag, and compares the count with the average. The
  # statistics are those of the AI analysis heatmap (see HeatmapStatistics),
  # with the project's auto tags as rows instead of analysis tags, counted over
  # the given ideas: the phase's ideas as Manage lists them.
  class PhaseAutoInsightsService
    include HeatmapStatistics

    MIN_PARTICIPANTS = 30
    MAX_P_VALUE = 0.05

    # `row` is an auto tag (InputTopic), `column` a CustomFieldBin. `idea_ids`
    # are the ideas behind the count: the ideas with the tag that the people
    # in the bin posted, liked, disliked or took part in.
    class Cell
      attr_reader :row, :column, :unit, :count, :p_value, :idea_ids
      attr_accessor :lift

      def initialize(row:, column:, unit:, count:, p_value:, idea_ids:)
        @row = row
        @column = column
        @unit = unit
        @count = count
        @p_value = p_value
        @idea_ids = idea_ids
      end

      def significant?
        p_value <= MAX_P_VALUE
      end
    end

    def initialize(phase, ideas)
      @phase = phase
      @ideas = ideas
      @bins = {}
      @grids = {}
    end

    # Fewer participants make for findings that are mostly chance, as in the
    # AI analysis.
    def enough_participants?
      participants_count >= MIN_PARTICIPANTS
    end

    def participants_count
      @participants_count ||= ParticipantsService.new.project_participants_count(@phase.project)
    end

    # The project's auto tags: its internal tags and their children, in the
    # order of the tag list.
    def tags
      @tags ||= @phase.project.input_topics.where.not(id: InputTopic.publicly_visible).order(:lft).to_a
    end

    # The demographic questions of the phase that answers can be grouped by.
    def custom_fields
      @custom_fields ||= @phase.pmethod.phase_insights_class.new(@phase).demographic_custom_fields
        .select { |custom_field| CustomFieldBin.find_bin_claz_for(custom_field) }
    end

    # What can be counted, as in the AI analysis.
    def units
      pmethod = @phase.pmethod
      HeatmapCell::UNIT_TYPES.select do |unit|
        case unit
        when 'likes', 'dislikes' then pmethod.supports_reacting?
        when 'participants' then pmethod.supports_public_visibility?
        else true
        end
      end
    end

    # The answers of a question, in the order of its options or values.
    def bins(custom_field)
      @bins[custom_field.id] ||= begin
        CustomFieldBin.find_bin_claz_for(custom_field).generate_bins(custom_field)
        bins = custom_field.custom_field_bins.includes(:custom_field).to_a
        ActiveRecord::Associations::Preloader.new(
          records: bins.grep(CustomFieldBins::OptionBin),
          associations: { custom_field_option: [:area] }
        ).call
        # Bins made twice at the same time stand for the same answers.
        bins.uniq { |bin| [bin.class, bin.custom_field_option_id, bin.values, bin.range] }
          .sort_by { |bin| bin_order(bin) }
      end
    end

    # One cell per auto tag and answer of the question.
    def heatmap(unit:, custom_field:)
      @grids[[unit, custom_field.id]] ||= begin
        field_bins = bins(custom_field)
        counts = count(unit, custom_field, field_bins)
        cells = tags.product(field_bins).map do |tag, bin|
          count = counts[:both][[tag.id, bin.id]]
          _chi2, p_value = chi_square(
            contingency(count, counts[:with_tag][tag.id], counts[:in_bin][bin.id], counts[:total])
          )
          Cell.new(
            row: tag, column: bin, unit:, count:, p_value:,
            idea_ids: counts[:idea_ids][[tag.id, bin.id]].to_a
          )
        end
        add_lift!(cells)
      end
    end

    # The cells that stand out, over every question and unit: the most
    # different from the average first.
    def findings
      units.product(custom_fields)
        .flat_map { |unit, custom_field| heatmap(unit:, custom_field:) }
        .select { |cell| cell.significant? && cell.count > 0 }
        .sort_by { |cell| -(1 - cell.lift).abs }
    end

    private

    # Per pair of an auto tag and an answer, how many of the counted items
    # (ideas, likes, dislikes or participants) have both; and how many have
    # the tag, the answer, or are counted at all.
    def count(unit, custom_field, field_bins)
      counts = {
        both: Hash.new(0),
        with_tag: Hash.new(0),
        in_bin: Hash.new(0),
        total: 0,
        idea_ids: Hash.new { |hash, key| hash[key] = Set.new }
      }

      items(unit).each do |user_id, idea_ids|
        counts[:total] += 1
        tagged_ideas = idea_ids.each_with_object(Hash.new { |hash, key| hash[key] = [] }) do |idea_id, ideas|
          tag_ids_by_idea[idea_id]&.each { |tag_id| ideas[tag_id] << idea_id }
        end
        answer = user_id && users[user_id]&.answer_for_key(custom_field.key)&.value
        user_bins = field_bins.select { |bin| bin.in_bin?(answer) }

        tagged_ideas.each_key { |tag_id| counts[:with_tag][tag_id] += 1 }
        user_bins.each { |bin| counts[:in_bin][bin.id] += 1 }
        tagged_ideas.each do |tag_id, tag_idea_ids|
          user_bins.each do |bin|
            counts[:both][[tag_id, bin.id]] += 1
            counts[:idea_ids][[tag_id, bin.id]].merge(tag_idea_ids)
          end
        end
      end

      counts
    end

    # The counted items, as the user behind each and the ideas it is about.
    def items(unit)
      case unit
      when 'inputs'
        @ideas.pluck(:author_id, :id).map { |author_id, idea_id| [author_id, [idea_id]] }
      when 'likes', 'dislikes'
        Reaction.where(reactable_type: 'Idea', reactable_id: @ideas.select(:id), mode: unit == 'likes' ? 'up' : 'down')
          .pluck(:user_id, :reactable_id).map { |user_id, idea_id| [user_id, [idea_id]] }
      when 'participants'
        participant_idea_ids.to_a
      else
        raise ArgumentError, "Invalid unit #{unit}"
      end
    end

    # Per participant, the ideas they took part in: as ParticipantsService
    # counts the participants of ideas (posting, commenting, reacting to the
    # idea or its comments), in one query per action.
    def participant_idea_ids
      comments = Comment.where(idea_id: @ideas.select(:id))
      pairs = @ideas.pluck(:author_id, :id) +
              comments.pluck(:author_id, :idea_id) +
              Reaction.where(reactable_type: 'Idea', reactable_id: @ideas.select(:id)).pluck(:user_id, :reactable_id) +
              Reaction.where(reactable_type: 'Comment', reactable_id: comments.select(:id))
                .joins('INNER JOIN comments ON comments.id = reactions.reactable_id')
                .pluck(:user_id, 'comments.idea_id')

      pairs.select(&:first).group_by(&:first).transform_values { |user_pairs| user_pairs.map(&:last).uniq }
    end

    def tag_ids_by_idea
      @tag_ids_by_idea ||= IdeasInputTopic.where(idea_id: @ideas.select(:id), input_topic_id: tags.map(&:id))
        .pluck(:idea_id, :input_topic_id)
        .group_by(&:first)
        .transform_values { |pairs| pairs.map(&:last) }
    end

    def users
      @users ||= begin
        user_ids = (@ideas.pluck(:author_id) + participant_idea_ids.keys).compact.uniq
        User.where(id: user_ids).includes(:custom_field_answers).index_by(&:id)
      end
    end

    # The 2x2 table of HeatmapStatistics#chi_square: whether an item has the
    # tag, and whether it is in the bin.
    def contingency(both, with_tag, in_bin, total)
      {
        [true, true] => both,
        [true, false] => with_tag - both,
        [false, true] => in_bin - both,
        [false, false] => total - with_tag - in_bin + both
      }
    end

    def bin_order(bin)
      case bin
      when CustomFieldBins::OptionBin then [bin.custom_field_option.ordering || 0]
      when CustomFieldBins::RangeBin, CustomFieldBins::AgeBin then [bin.range.begin || -Float::INFINITY]
      else [bin.values.to_s]
      end
    end
  end
end
