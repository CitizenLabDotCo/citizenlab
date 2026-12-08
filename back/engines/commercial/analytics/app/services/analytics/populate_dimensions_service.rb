# frozen_string_literal: true

module Analytics
  class PopulateDimensionsService
    class << self
      def run
        populate_dates
        populate_types
      end

      # Inserts only the missing types. The unique index on (name, parent) treats NULL parents
      # as distinct, so inserting the whole list would add a copy of each type without a parent.
      def populate_types
        missing = types.as_json - Analytics::DimensionType.all.as_json(only: %i[name parent])
        Analytics::DimensionType.insert_all(missing) if missing.any?
      end

      def types
        [
          { name: 'idea', parent: 'post' },
          { name: 'proposal', parent: 'post' },
          { name: 'comment', parent: 'idea' },
          { name: 'comment', parent: 'proposal' },
          { name: 'reaction', parent: 'idea' },
          { name: 'reaction', parent: 'comment' },
          { name: 'poll', parent: nil },
          { name: 'volunteer', parent: nil },
          { name: 'survey', parent: nil },
          { name: 'basket', parent: nil },
          { name: 'event_attendance', parent: nil },
          *Follower::FOLLOWABLE_TYPES.map { |type| { name: 'follower', parent: type.downcase } }
        ]
      end

      private

      def populate_dates
        from = Time.zone.today
        to = from + 180.days

        tenant_creation = AppConfiguration.instance.created_at
        first_idea = Idea.order(:created_at).limit(1).pluck(:created_at)[0]
        first_activity_date = [tenant_creation, first_idea].compact.min.to_date
        first_dimension_date, last_dimension_date = Analytics::DimensionDate.pick(
          Arel.sql('MIN(date)'),
          Arel.sql('MAX(date)')
        )

        if first_dimension_date.nil?
          from = first_activity_date
        else
          from = last_dimension_date + 1.day
          if first_activity_date < first_dimension_date
            # Back fill any earlier dates that may have been missed due to previous issue with population
            create_dates(first_activity_date, first_dimension_date - 1.day)
          end
        end
        create_dates(from, to)
      end

      def create_dates(from, to)
        insert_dates = (from..to).map do |date|
          {
            date: date,
            week: date.beginning_of_week.to_date,
            month: "#{date.year}-#{date.strftime('%m')}",
            year: date.year
          }
        end
        if insert_dates.present?
          insert_dates.each_slice(200) do |dates|
            Analytics::DimensionDate.insert_all(dates)
          end
        end
      end
    end
  end
end
