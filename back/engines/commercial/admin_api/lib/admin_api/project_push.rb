# frozen_string_literal: true

module AdminApi
  # Makes an unpublished draft project from a participation plan of Compass: its
  # title, description, areas, phases and events. The person who pushed it
  # becomes a moderator of the project, or gets an invitation with that role when
  # the platform does not know their email (see #answer for one that gets
  # neither). After the push, the project is changed in Engage only: Compass never
  # pushes the same plan again, so a push has no key that makes a second one
  # return the first.
  class ProjectPush
    PROJECT = %w[title_multiloc description_multiloc area_ids phases events].freeze
    PHASE = %w[title_multiloc participation_method placement_type start_at end_at].freeze
    EVENT = %w[title_multiloc date].freeze
    # The methods of a Compass plan. Those behind a feature need it on the platform.
    METHODS = %w[information ideation proposals native_survey poll voting volunteering common_ground].freeze
    # A plan has no voting method: the admin chooses it in Engage before the phase starts.
    VOTING_METHOD = 'single_voting'

    # @param project [Hash] see PROJECT, PHASE and EVENT
    # @param pusher [Hash] `email` and `name` of the person who pushed
    def initialize(project, pusher:)
      @params = project.is_a?(Hash) ? project.deep_stringify_keys : {}
      @pusher = pusher.is_a?(Hash) ? pusher.stringify_keys : {}
    end

    # @return [Hash] `project` (the id) and `pusher` (see #answer)
    # @raise [Refused] with the code `no_person`, `invalid` or `conflict`
    def call
      raise Refused, 'no_person' unless email

      validate!
      ActiveRecord::Base.transaction do
        # One push at a time checks the seats and takes one.
        AppConfiguration.instance.lock!
        user = User.find_by_cimail(email)
        answer = answer(user)
        moderator = user if %w[moderator invited].include?(answer)
        project = create_project(moderator)
        # In the order of their dates: Engage checks a phase against the phases saved before it.
        @params['phases'].each_with_index.sort_by { |phase, index| [date(phase['start_at']), index] }.each do |phase, index|
          create(phase_record(project, phase), SideFxPhaseService, moderator, "phases.#{index}")
        end
        @params['events'].to_a.each_with_index { |event, index| create(event_record(project, event), SideFxEventService, moderator, "events.#{index}") }
        if moderator
          welcome!(moderator)
        elsif answer == 'invited'
          invite!(project)
        end
        { project: project.id, pusher: answer }
      end
    rescue ActiveRecord::RecordNotUnique
      raise Refused, 'conflict'
    rescue ActiveRecord::RecordInvalid => e
      raise Refused.new('invalid', { e.record.class.name.underscore => e.record.errors.details })
    end

    private

    def email
      value = @pusher['email']
      value.strip if value.is_a?(String) && value.include?('@')
    end

    # What the person who pushed gets: `moderator`, `invited` (a new or an open invitation
    # with the role), `not_added` or `no_seat` (the draft is made, an admin gives access).
    # Compass vouches for the address, not for the account that has it: an account gets
    # the role only when its owner proved the address (a confirmation, also through SSO,
    # or the invitation that the address got), and is not blocked. Like an admin in
    # Engage, a push takes no moderator seat beyond those of the plan.
    def answer(user)
      return seat_free?(nil) ? 'invited' : 'no_seat' unless user
      return 'not_added' if user.blocked?

      pending = user.invite_pending?
      return 'not_added' if pending && !user.invitee_invite
      return 'not_added' unless pending || user.admin? || user.email_confirmed_at.present?
      return 'no_seat' unless seat_free?(user)

      pending ? 'invited' : 'moderator'
    end

    # Go Vocal staff take no seat (`User.billed_moderators`).
    def seat_free?(user)
      return true if User.new(email: email).govocal_or_citizenlab_email?

      !UserExceedsSeatsService.new({ 'seat_type' => 'moderator', 'user_id' => user&.id, 'user_email' => email }).execute
    end

    # The project side effects add the role without the side effects of a user: the notification and the seats.
    def welcome!(user)
      SideFxUserService.new.after_update(user, nil) if user.roles_previously_changed?
      renew!(user.invitee_invite) if user.invite_pending?
    end

    # The invitation runs its days again from the push, and is sent again: also one that
    # an admin made without email, since the person asked for access by pushing. One
    # from before invitations expired keeps its date, so that it still never expires.
    def renew!(invite)
      renewed = invite.created_at >= Invite::NO_EXPIRY_BEFORE_CREATED_AT ? { created_at: Time.current } : {}
      invite.update!(send_invite_email: true, **renewed)
      LogActivityJob.perform_later(invite, 'resent', nil, nil)
    end

    def locales = @locales ||= AppConfiguration.instance.settings('core', 'locales')

    def validate!
      errors = {}
      unknown = @params.keys - PROJECT
      errors['base'] = unknown.map { |name| { error: 'unknown_attribute', value: name } } if unknown.any?
      errors['title_multiloc'] = [{ error: 'blank' }] if title(@params).blank?
      errors['area_ids'] = [{ error: 'invalid' }] unless areas_known?
      phases = @params['phases']
      if phases.is_a?(Array) && phases.any?
        phases.each_with_index { |phase, index| add(errors, "phases.#{index}", phase_errors(phase)) }
      else
        errors['phases'] = [{ error: 'blank' }]
      end
      events = @params['events'] || []
      if events.is_a?(Array)
        events.each_with_index { |event, index| add(errors, "events.#{index}", event_errors(event)) }
      else
        errors['events'] = [{ error: 'invalid' }]
      end
      raise Refused.new('invalid', errors) if errors.any?
    end

    def add(errors, key, found)
      errors[key] = found if found.any?
    end

    def phase_errors(phase)
      return { base: [{ error: 'invalid' }] } unless phase.is_a?(Hash)

      errors = unknown(phase, PHASE)
      errors[:title_multiloc] = [{ error: 'blank' }] if title(phase).blank?
      errors[:participation_method] = [{ error: method_error(phase['participation_method']) }] if method_error(phase['participation_method'])
      errors[:placement_type] = [{ error: 'invalid' }] if phase['placement_type'].present? && Phase::PLACEMENT_TYPES.exclude?(phase['placement_type'])
      errors[:start_at] = [{ error: 'invalid' }] unless date(phase['start_at'])
      errors[:end_at] = [{ error: 'invalid' }] if phase['end_at'].present? && !date(phase['end_at'])
      errors
    end

    def event_errors(event)
      return { base: [{ error: 'invalid' }] } unless event.is_a?(Hash)

      errors = unknown(event, EVENT)
      errors[:title_multiloc] = [{ error: 'blank' }] if title(event).blank?
      errors[:date] = [{ error: 'invalid' }] unless date(event['date'])
      errors
    end

    def unknown(item, attributes)
      names = item.keys - attributes
      names.any? ? { base: names.map { |name| { error: 'unknown_attribute', value: name } } } : {}
    end

    def method_error(method)
      return 'inclusion' if METHODS.exclude?(method)

      # The gates of the admin UI, as the MCP server keeps them.
      flag = McpServer::Tools::CreatePhase::GATED_METHODS[method]
      'feature_not_active' if flag && !AppConfiguration.instance.feature_activated?(flag)
    end

    def areas_known?
      ids = @params['area_ids'] || []
      # A malformed id is cast to nil, so it counts as unknown.
      ids.is_a?(Array) && ids.all?(String) && Area.where(id: ids).count == ids.uniq.size
    end

    # Only the languages of the platform, without blanks.
    def title(item) = multiloc(item['title_multiloc'])

    def multiloc(value)
      value.is_a?(Hash) ? value.stringify_keys.slice(*locales).select { |_, text| text.is_a?(String) && text.strip.present? } : {}
    end

    def date(value)
      Date.iso8601(value) if value.is_a?(String)
    rescue ArgumentError # Date::Error, and a string too long to read
      nil
    end

    def create_project(user)
      description = multiloc(@params['description_multiloc'])
      project = Project.new(
        title_multiloc: title(@params),
        description_preview_multiloc: description,
        area_ids: (@params['area_ids'] || []).uniq,
        admin_publication_attributes: { publication_status: 'draft' }
      )
      create(project, SideFxProjectService, user, 'project')
      describe!(project, description) if description.any?
      project
    end

    # In place of the placeholder of the intro text of the project page that Engage makes for a new project.
    def describe!(project, description)
      layout = ContentBuilder::Layout.find_by(content_buildable: project, code: ContentBuilder::ProjectPageLayoutService::CODE)
      intro = layout&.craftjs_json&.dig(ContentBuilder::ProjectPageLayoutService::INTRO_TEXT_ID)
      return unless intro

      intro['props'] = intro['props'].to_h.merge('text' => description.transform_values { |text| html(text) })
      layout.save!
    end

    # The description is plain text: one paragraph per block of lines.
    def html(text)
      text.strip.split(/\n\s*\n/).map { |block| "<p>#{ERB::Util.html_escape(block.strip)}</p>" }.join
    end

    def phase_record(project, phase)
      record = Phase.new(
        project: project,
        title_multiloc: title(phase),
        participation_method: phase['participation_method'],
        placement_type: phase['placement_type'].presence || 'on_timeline',
        start_at: date(phase['start_at']),
        # Engage keeps the end as the midnight after the last day (`Phase#end_date`).
        end_at: phase['end_at'].present? ? date(phase['end_at']) + 1.day : nil,
        voting_method: phase['participation_method'] == 'voting' ? VOTING_METHOD : nil
      )
      # The words of the survey card, as the Community Monitor survey gets them.
      if record.pmethod.supports_survey_form?
        record.native_survey_title_multiloc = MultilocService.new.i18n_to_multiloc('phases.native_survey_title')
        record.native_survey_button_multiloc = MultilocService.new.i18n_to_multiloc('phases.native_survey_button')
      end
      record
    end

    # A plan knows the day of an event, not its hours: the whole day, in the time zone of the platform.
    def event_record(project, event)
      day = date(event['date'])
      start = zone.local(day.year, day.month, day.day)
      Event.new(project: project, title_multiloc: title(event), start_at: start, end_at: start.end_of_day)
    end

    def zone
      @zone ||= ActiveSupport::TimeZone[AppConfiguration.instance.settings.dig('core', 'timezone').to_s] || Time.zone
    end

    # The side effects of the admin UI. Those of a project with a user make the user a moderator of it.
    def create(record, side_fx, user, key)
      side_fx.new.before_create(record, user)
      raise Refused.new('invalid', { key => record.errors.details }) unless record.save

      side_fx.new.after_create(record, user)
      record
    end

    def invite!(project)
      # A name that Engage refuses for a person (an address, often, in Compass) is left out.
      name = @pusher['name'].to_s.include?('@') ? '' : @pusher['name'].to_s
      first_name, last_name = name.strip.split(/\s+/, 2)
      Invites::Service.new.bulk_create([{
        'email' => email, 'first_name' => first_name, 'last_name' => last_name,
        'roles' => [{ 'type' => 'project_moderator', 'project_id' => project.id }]
      }])
    rescue Invites::FailedError => e
      raise Refused.new('invalid', { 'pusher' => e.errors.map { |error| { error: error.error_key.to_s } } })
    end
  end
end
