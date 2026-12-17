# frozen_string_literal: true

require Rails.root.join('lib/email_domain_blacklist')

module DecidimImporter
  module Extractors
    # Decidim users CSV (`02--users.csv`) ──▶ Go Vocal `User`.
    #
    # Only **confirmed, non-deleted, non-blocked** accounts with an email Go Vocal would accept are
    # imported (planning decision: no spam/anonymised accounts, no unconfirmed-email accounts, no
    # passwords). Decidim exports carry plenty of spam accounts whose email domain is on Go Vocal's
    # blacklist (`config/our_domain_blacklist.txt` + the disposable-domains list); the `User` model
    # rejects those, and since template application is all-or-nothing, a single one would abort the
    # whole import — so they're skipped here. The Decidim `uid` is preserved verbatim in
    # `unique_code` so contributions can be re-linked. The plain-text "about" and personal URL are
    # folded into the bio; demographics found in `extended_data` (Decidim's JSON blob for the
    # configured extra user fields) become custom field answers.
    class UsersExtractor < BaseExtractor
      # The first name of a user whose Decidim name is blank.
      UNKNOWN_NAME = 'Unknown'

      COLUMNS = {
        uid: 'uid',
        name: 'name',
        email: 'email',
        blocked: 'blocked',
        confirmed_at: 'confirmed_at',
        deleted_at: 'deleted_at',
        locale: 'locale',
        about: 'about',
        personal_url: 'personal_url',
        avatar: 'avatar',
        admin: 'admin',
        extended_data: 'extended_data',
        created_at: 'created_at',
        updated_at: 'updated_at'
      }.freeze

      GENDER_MAP = { 'male' => 'male', 'female' => 'female', 'other' => 'unspecified' }.freeze

      # @param extra_text_field_keys [Array<String>] `extended_data` keys that the organization's
      #   `extra_user_fields` config exposes as free-text Go Vocal custom fields (e.g.
      #   'phone_number'). Their raw values are copied verbatim as answers.
      # @param anonymize_users [Boolean] when true, every directly-identifying field is faked or
      #   dropped so no real PII leaves the source (see {#anonymize_pii!}): the name and a deterministic
      #   `*@example.org` email are faked; the avatar, free-text bio/personal URL and free-text
      #   demographic answers are removed; only the gender/birthyear aggregates are kept. Accounts are
      #   still *filtered* on their real email (spam domains) — only the stored values are anonymised.
      # @param platform_locales [Array<String>] the Go Vocal locales the import adds to the tenant (see
      #   {AppConfigMapper#mapped_locales}). Empty when the export doesn't say which ones it offers.
      def initialize(rows, ref_map, extra_text_field_keys: [], anonymize_users: false, platform_locales: [], **)
        super(rows, ref_map, **)
        @extra_text_field_keys = extra_text_field_keys
        @anonymize_users = anonymize_users
        @platform_locales = platform_locales
        @dropped_birthyears = 0
      end

      # Birth years left out because Go Vocal would reject them (see {#birthyear_from}).
      attr_reader :dropped_birthyears

      def run
        rows.filter_map { |row| build_user(row) }
      end

      private

      def build_user(row)
        uid = present_value(row[COLUMNS[:uid]])
        email = present_value(row[COLUMNS[:email]])
        return nil if uid.nil?
        return nil if email.nil?
        return nil if present_value(row[COLUMNS[:deleted_at]])
        return nil if present_value(row[COLUMNS[:confirmed_at]]).nil?
        return nil if truthy?(row[COLUMNS[:blocked]])
        return nil if blacklisted_email_domain?(email)

        attributes = {
          'email' => email,
          'locale' => user_locale(row),
          'bio_multiloc' => bio_multiloc(row),
          'unique_code' => uid,
          'registration_completed_at' => timestamp(row[COLUMNS[:created_at]]),
          'created_at' => timestamp(row[COLUMNS[:created_at]]),
          'updated_at' => timestamp(row[COLUMNS[:updated_at]]),
          'imported' => true
          # No password is set or migrated: `User` has `has_secure_password validations: false`, so a
          # passwordless account is valid (`no_password?`). Imported users claim their account and set a
          # password later via the invite / SSO / password-reset flow.
        }
        attributes.merge!(name_attributes(row))

        roles = roles_for(row)
        attributes['roles'] = roles if roles.any?

        values = answer_values(row)

        avatar = present_value(row[COLUMNS[:avatar]])
        attributes['remote_avatar_url'] = avatar if avatar

        # Scrub PII last, once every identifying field is present, so nothing is added back after.
        if @anonymize_users
          anonymize_pii!(attributes, uid)
          values = values.except(*@extra_text_field_keys)
        end

        # Preset the slug from the (unique) uid so the User model skips its own slug generation on insert
        # (Sluggable#generate_slug returns early when a slug is present). That generation probes the DB for
        # each candidate slug — for thousands of nameless users all basing off `anonym-`, it climbs
        # `anonym-N` a query at a time, degrading to O(n²). A uid-derived slug is unique and valid, so no
        # probing is needed; the slug isn't user-facing here.
        slug = Slug.sanitize(uid)
        attributes['slug'] = slug if slug

        # Go Vocal requires case-insensitively unique emails; Decidim occasionally has two accounts on the
        # same one. Collapse the duplicate onto the first: alias this uid to that user so its references
        # (authorship, follows, votes) still resolve, and emit a single user — otherwise the second insert
        # trips the unique-email index. (Anonymised emails are unique per uid, so this only fires on real ones.)
        email_key = attributes['email'].downcase
        if (existing = seen_users_by_email[email_key])
          ref_map.register_alias(uid, existing)
          return skip(uid, "duplicate email #{attributes['email']}")
        end

        user = ref_map.register(uid, Record.new('user', attributes))
        values.each do |key, value|
          register_answer(user, key, value, custom_field: ref_map.fetch("decidim-userfield-#{key}"))
        end
        seen_users_by_email[email_key] = user
      end

      # A Decidim user's locale can be one the organization doesn't offer, but `User` only accepts the
      # platform's locales, and a single invalid user aborts the whole import.
      def user_locale(row)
        locale = locale_mapper.map(row[COLUMNS[:locale]])
        return locale if @platform_locales.empty? || @platform_locales.include?(locale)

        primary_locale
      end

      def seen_users_by_email
        @seen_users_by_email ||= {}
      end

      # True when the email's domain is on the same blacklist the `User` model validates against, so
      # we skip the account rather than letting it fail (and roll back) the whole import.
      def blacklisted_email_domain?(email)
        domain = email.split('@').last&.strip&.downcase
        return false if domain.blank?

        email_domain_blacklist.include?(domain)
      end

      def email_domain_blacklist
        @email_domain_blacklist ||= EmailDomainBlacklist.load.to_set
      end

      # Replaces or removes every directly-identifying field so no real PII leaves the source: a fake
      # name, a fake-but-stable-and-unique email derived from the Decidim uid (so it stays unique across
      # the dump and reproducible; `example.org` is reserved and never blacklisted), and removal of the
      # avatar and the free-text bio/personal URL. {#build_user} drops the free-text demographic answers
      # (phone number, postal code, …); the coarse aggregates Go Vocal reports on (gender, birthyear)
      # are kept so anonymised dumps stay useful for testing.
      def anonymize_pii!(attributes, uid)
        attributes['email'] = "user-#{Digest::SHA256.hexdigest(uid)[0, 12]}@example.org"
        attributes['first_name'] = Faker::Name.first_name
        attributes['last_name'] = Faker::Name.last_name
        attributes.delete('bio_multiloc')
        attributes.delete('remote_avatar_url')
      end

      # Decidim stores a single display name; split into first/last (last token => last name).
      def name_attributes(row)
        name = sanitize_name(present_value(row[COLUMNS[:name]]))
        return { 'first_name' => UNKNOWN_NAME } if name.nil?

        parts = name.split(/\s+/)
        return { 'first_name' => name } if parts.size == 1

        { 'first_name' => parts[0..-2].join(' '), 'last_name' => parts[-1] }
      end

      # `User` rejects `@` in first/last name (`format: { without: /@/ }`) — the only character restriction
      # on names — and Decidim display names occasionally contain one. Strip it so the record validates;
      # a name left blank by the removal falls back to {UNKNOWN_NAME} via {#name_attributes}.
      def sanitize_name(name)
        return nil if name.nil?

        cleaned = name.delete('@').strip
        cleaned.presence
      end

      # `about` is a plain string (sometimes a multiloc JSON on multilingual platforms); the URL is
      # appended as an HTML paragraph in each present locale.
      def bio_multiloc(row)
        about = multiloc(row[COLUMNS[:about]])
        url = present_value(row[COLUMNS[:personal_url]])
        return about if url.nil?

        url_html = "<p>#{url}</p>"
        return { primary_locale => url_html } if about.empty?

        about.transform_values { |text| [text, url_html].compact.join("\n") }
      end

      def roles_for(row)
        truthy?(row[COLUMNS[:admin]]) ? [{ 'type' => 'admin' }] : []
      end

      # Decidim's `extended_data` is a JSON blob holding the configured extra user fields
      # (gender, phone_number, date_of_birth, …). Pick the demographic ones GV has built-in slots
      # for, plus the configured extra text fields, keyed by the field they answer.
      def answer_values(row)
        data = Parsing.parse_json(row[COLUMNS[:extended_data]]) || {}
        values = {}

        gender = GENDER_MAP[present_value(data['gender'])&.downcase]
        values['gender'] = gender if gender

        birthyear = birthyear_from(data['date_of_birth'])
        values['birthyear'] = birthyear if birthyear

        @extra_text_field_keys.each do |key|
          value = present_value(data[key])
          values[key] = value if value
        end

        values
      end

      # The 4-digit year of a free-text date of birth. A year the answer would reject (typos such as 2075
      # or 0024) is left out and counted, as one invalid answer would abort the whole import.
      def birthyear_from(value)
        str = present_value(value)
        return nil if str.nil?

        year = str[/\d{4}/]&.to_i
        return year if year.nil? || CustomFieldAnswer.valid_birthyear?(year)

        @dropped_birthyears += 1
        nil
      end
    end
  end
end
