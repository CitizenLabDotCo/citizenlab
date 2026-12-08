module ReportBuilder
  class Queries::Analytics::Invitations < Queries::Analytics::Base
    def run_query(
      start_at: nil,
      end_at: nil,
      compare_start_at: nil,
      compare_end_at: nil,
      project_id: nil,
      phase_id: nil,
      exclude_admins_and_moderators: false,
      **_other_props
    )
      refuse_unfiltered_ids!(project_id, phase_id)

      registrations = without_admins_and_moderators(Analytics::FactRegistration.all, exclude_admins_and_moderators)

      # Within a date range, the pending count is not shown.
      with_pending = start_at.blank? || end_at.blank?

      [
        invitation_count(registrations, start_at, end_at),
        invitation_count(registrations, compare_start_at, compare_end_at),
        (invitation_count(registrations, start_at, end_at, invite_status: 'pending') if with_pending),
        invitation_count(registrations, start_at, end_at, invite_status: 'accepted'),
        invitation_count(registrations, compare_start_at, compare_end_at, invite_status: 'accepted')
      ].compact
    end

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
    def invitation_count(registrations, from, to, invite_status: nil)
      date_dimension = invite_status == 'accepted' ? :dimension_date_accepted : :dimension_date_invited
      registrations = registrations.left_joins(date_dimension).where(date_condition(date_dimension, from, to))
      if invite_status
        registrations = registrations.left_joins(:dimension_user).where(dimension_user: { invite_status: })
      end

      pluck_rows(registrations, 'count' => 'COUNT(*)')
    end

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
