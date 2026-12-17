# frozen_string_literal: true

module Export
  # A large input responses export is stored as a ZIP of PDF parts. ZIP is
  # only allowed here, not in BaseFileUploader, so admins cannot upload ZIP
  # files elsewhere on the platform.
  class ResultFileUploader < BaseFileUploader
    def extension_allowlist
      %w[pdf zip]
    end
  end
end
