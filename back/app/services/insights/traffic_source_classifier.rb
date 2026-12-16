module Insights
  # Sorts the referrer of an impact tracking session into a referrer type.
  # Shared by the Report Builder traffic sources widget and the public API.
  class TrafficSourceClassifier
    DIRECT_ENTRY_CASES = [
      "WHEN referrer IS NULL OR referrer = '' THEN 'direct_entry'"
    ]

    SEARCH_ENGINE_REFERRERS = ['android-app://com.google.android.googlequicksearchbox']
    SEARCH_ENGINE_DOMAINS = %w[
      google bing duckduckgo ecosia yahoo yandex msn qwant startpage
      search.brave search.yahoo cl.search.yahoo
    ].freeze

    SOCIAL_NETWORK_REFERRERS = ['android-app://com.linkedin.android']
    SOCIAL_NETWORK_DOMAINS = %w[
      facebook instagram linkedin snapchat reddit hoplr tiktok twitter x
      m.facebook l.facebook lm.facebook l.instagram out.reddit lnkd.in bsky
    ].freeze

    SSO_REFERRERS = %w[
      https://accounts.claveunica.gob.cl
      https://accounts.google.com
      https://login.microsoftonline.com
      https://my.esr.nhs.uk
      https://nemlog-in.mitid.dk
      https://frederikssund.criipto.id
      https://pvp.wien.gv.at
      https://app.franceconnect.gouv.fr
    ]

    class << self
      # SQL expression that gives the referrer type of a row with a `referrer` column.
      def referrer_type_sql
        cases = DIRECT_ENTRY_CASES
        cases += generate_cases(SEARCH_ENGINE_REFERRERS, SEARCH_ENGINE_DOMAINS, 'search_engine')
        cases += generate_cases(SOCIAL_NETWORK_REFERRERS, SOCIAL_NETWORK_DOMAINS, 'social_network')
        cases += generate_cases(SSO_REFERRERS, [], 'sso_redirect')

        "CASE #{cases.join(' ')} ELSE 'other' END"
      end

      private

      def generate_cases(referrers, domains, type)
        domain_variants = referrers.dup

        domains.each do |domain|
          domain_variants += generate_domain_variants(domain)
        end

        domain_variants.map do |domain_variant|
          "WHEN starts_with(referrer, '#{domain_variant}') THEN '#{type}'"
        end
      end

      def generate_domain_variants(domain)
        [
          "https://#{domain}",
          "https://www.#{domain}",
          "http://#{domain}",
          "http://www.#{domain}"
        ]
      end
    end
  end
end
