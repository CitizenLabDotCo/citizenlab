module ReportBuilder
  class Queries::Analytics::Invitations < Queries::Analytics::Base
    protected

    def query(
      start_at: nil,
      end_at: nil,
      compare_start_at: nil,
      compare_end_at: nil,
      project_id: nil,
      phase_id: nil,
      **_other_props
    )
      refuse_unfiltered_ids!(project_id, phase_id)

      total = count_query(start_at, end_at)
      total_compared_period = count_query(compare_start_at, compare_end_at)
      pending = count_query(start_at, end_at, invite_status: 'pending')
      accepted = count_query(start_at, end_at, invite_status: 'accepted')
      accepted_compared_period = count_query(compare_start_at, compare_end_at, invite_status: 'accepted')

      # Within a date range, the pending count is not shown.
      if start_at.present? && end_at.present?
        return [total, total_compared_period, accepted, accepted_compared_period]
      end

      [total, total_compared_period, pending, accepted, accepted_compared_period]
    end

    private

    # Accepted invitations are dated by the day they were accepted, all others by
    # the day they were sent.
    def count_query(from, to, invite_status: nil)
      date_dimension = invite_status == 'accepted' ? 'dimension_date_accepted' : 'dimension_date_invited'
      filters = {
        'dimension_user.invite_status': invite_status,
        **date_filter(date_dimension, from, to)
      }.compact

      {
        fact: 'registration',
        aggregations: { all: 'count' },
        filters: filters.presence
      }.compact
    end
  end
end
