# frozen_string_literal: true

# Copenhagen KKI location API: derives a citizen's municipality code from their
# CPR number. Its configuration lives in the `nemlog_in` verification method
# (the `kki_*` config parameters); the API is considered enabled when a URI is set.
class CustomIdMethods::NemlogIn::KkiLocationApi
  TIMEOUT = 10 # seconds

  def configured?
    api_config[:kki_uri].present?
  end

  # Returns nil whenever the API gives no code, whatever the reason.
  def municipality_code(cpr_number)
    return unless configured?
    return if cpr_number.blank?

    response = HTTParty.get(
      api_config[:kki_uri] + cpr_number,
      headers: headers,
      basic_auth: { username: api_config[:kki_username], password: api_config[:kki_password] },
      timeout: TIMEOUT
    )
    return report_failure('Error in KKI Location API', status_code: response.code, cpr_number:) unless response.success?

    body = response.parsed_response
    code = body['cprMunicipalityCode'] if body.is_a?(Hash)

    if code.blank?
      return report_failure('No municipality code in KKI Location API response', status_code: response.code, cpr_number:)
    end

    code
  rescue StandardError => e
    # Network, TLS and parsing errors.
    report_failure('Error in KKI Location API', error: e.class.name, cpr_number:)
  end

  private

  def report_failure(message, **extra)
    ErrorReporter.report_msg(message, extra: extra)
    nil
  end

  def headers
    result = { 'Content-Type' => 'application/json' }

    # we'll definitely use it for test env, not sure about production
    if api_config[:kki_custom_headers].present?
      api_config[:kki_custom_headers].split(',').each do |header|
        header_name, header_value = header.split(':').map(&:strip)
        result[header_name] = header_value
      end
    end

    result
  end

  def api_config
    @api_config ||= ::Verification::VerificationService.new.method_by_name('nemlog_in')&.config || {}
  end
end
