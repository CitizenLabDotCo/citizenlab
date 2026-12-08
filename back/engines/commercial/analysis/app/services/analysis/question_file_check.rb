# frozen_string_literal: true

module Analysis
  # Whether a file a manager uploads can go with a question in the input
  # manager: a document, spreadsheet, slides, text or an image the LLMs read,
  # of at most MAX_SIZE. The type comes from the file's bytes, never from what
  # the browser says. The name only tells apart types that share their bytes,
  # such as plain text and CSV.
  class QuestionFileCheck
    MAX_FILES = 5
    MAX_SIZE = 20.megabytes

    TEXT_TYPES = %w[text/plain text/markdown text/csv text/tab-separated-values].freeze
    TYPES = [
      'application/pdf',
      'application/rtf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.oasis.opendocument.text',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.oasis.opendocument.spreadsheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.oasis.opendocument.presentation',
      # The images every LLM of the input manager reads.
      'image/png',
      'image/jpeg',
      'image/gif',
      'image/webp',
      *TEXT_TYPES
    ].freeze

    # Text has no bytes that mark it, so the name names it. A file named as
    # text that holds a null byte early on is not text.
    TEXT_SNIFF_LENGTH = 8.kilobytes

    # @param file [Files::File] with its content not stored yet.
    def initialize(file)
      @file = file
    end

    # A machine-readable reason the file can't go with a question, or nil.
    def error
      return :unsupported_file_type if @file.content.blank?
      return :file_too_large if @file.content.size > MAX_SIZE

      :unsupported_file_type if !content_type
    end

    # The type of the file, from its bytes. Nil when it is not one of TYPES.
    def content_type
      return @content_type if defined?(@content_type)
      return @content_type = nil if @file.content.blank?

      bytes = @file.content.read.to_s
      type = Marcel::MimeType.for(StringIO.new(bytes), name: @file.name)
      type = nil if TEXT_TYPES.include?(type) && bytes.byteslice(0, TEXT_SNIFF_LENGTH).include?("\x00")

      @content_type = TYPES.include?(type) ? type : nil
    end
  end
end
