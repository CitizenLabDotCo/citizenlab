module Analysis
  module LLM
    class RubyLLM < Base
      FALLBACK_CONTEXT_WINDOW = 200_000

      # Not using RubyLLM's `Provider.configured?` because it treats empty strings as set.
      def self.configured?
        llm = new
        provider = ::RubyLLM::Provider.resolve(llm.chat_options.fetch(:provider))

        provider.configuration_requirements.all? do |req|
          llm.chat_context.config.public_send(req).present?
        end
      end

      def chat(prompt, **params)
        # A Tempfile is deleted once its object is garbage collected, and the gem
        # only reads the paths inside `ask`. So hold on to the objects until then.
        text, tempfiles = extract_text_and_files(prompt)

        chat = build_chat

        if params[:response_schema]
          chat = chat.with_schema(params[:response_schema])
        end

        ask_kwargs = {}
        ask_kwargs[:with] = tempfiles.map(&:path) if tempfiles.present?

        response = chat.ask(text, **ask_kwargs)
        response.content
      end

      def chat_async(prompt, **params)
        build_chat.ask(prompt, **params) do |chunk|
          # Reasoning models stream their thinking first, in chunks without content.
          yield(chunk.content) unless chunk.content.nil?
        end
      end

      # Models that RubyLLM doesn't know (e.g. Claude on Bedrock, used with
      # `assume_model_exists`) report no context window: they get the smallest
      # window of the models we use that way, so token checks keep working.
      def context_window
        chat_context.chat(model:, **chat_options).model.context_window || FALLBACK_CONTEXT_WINDOW
      end

      # The model ID as returned by RubyLLM.models.chat_models
      def model
        raise NotImplementedError
      end

      def accuracy
        0.7
      end

      # Override in subclass to provide a specific RubyLLM context configuration for this model
      # See https://rubyllm.com/configuration/#contexts-isolated-configurations
      def chat_context
        ::RubyLLM
      end

      # Override in subclass to provide options to RubyLLM.chat
      def chat_options
        {}
      end

      # Override in subclass to send raw parameters with every request (e.g. `reasoning_effort`)
      def chat_params
        {}
      end

      private

      def build_chat
        chat = chat_context.chat(model:, **chat_options)
        chat_params.present? ? chat.with_params(**chat_params) : chat
      end

      # RubyLLM's chat.ask() only accepts a string message + file paths (via `with:`).
      # When prompt is a Message object (e.g. text + PDF), we need to separate them.
      def extract_text_and_files(prompt)
        return [prompt, []] if prompt.is_a?(String)

        message = Message.wrap(prompt)
        texts = []
        tempfiles = []

        message.inputs.each do |input|
          case input
          when String
            texts << input
          when Files::File
            tempfiles << file_to_tempfile(input)
          else
            raise ArgumentError, "Unsupported content type: #{input.class}. Must be String or Files::File."
          end
        end

        [texts.join("\n"), tempfiles]
      rescue StandardError
        # The caller never gets these tempfiles, so nothing else can delete them.
        tempfiles&.each(&:close!)
        raise
      end

      # RubyLLM's `with:` param expects local file paths, not Files::File objects.
      # Writes the file content to a tempfile and returns the closed Tempfile.
      def file_to_tempfile(file)
        file_content = if file.text?
          # RubyLLM inlines text files in a <file> block, which is JSON-encoded as
          # UTF-8, so invalid bytes have to go before the gem sees them.
          to_utf8(file.content.read)
        elsif file.mime_type == 'application/pdf' || file.image?
          file.content.read
        elsif file.preview.nil? || file.preview.status == 'failed'
          raise UnsupportedAttachmentError, file.mime_type
        elsif file.preview.status == 'pending'
          raise PreviewPendingError
        else
          file.preview.content.read
        end

        ext = ::File.extname(file.name).presence || '.bin'
        tempfile = Tempfile.new(['llm_attachment', ext])
        tempfile.binmode
        tempfile.write(file_content)
        tempfile.close
        tempfile
      end

      # Text files are regularly not UTF-8: Windows editors still write CP1252,
      # which is a superset of Latin-1 on the printable bytes.
      def to_utf8(bytes)
        bytes.force_encoding(Encoding::UTF_8).scrub do |invalid|
          invalid.encode(Encoding::UTF_8, Encoding::WINDOWS_1252, undef: :replace)
        end
      end
    end
  end
end
