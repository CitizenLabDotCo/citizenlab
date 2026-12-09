module Analysis
  module LLM
    class MistralSmall4 < RubyLLM
      # The model ID as returned by RubyLLM.models.chat_models
      def model
        'mistral-small-2603'
      end

      def self.family
        'mistral'
      end

      def accuracy
        0.5
      end

      def chat_options
        {
          provider: 'mistral',
          assume_model_exists: true
        }
      end

      def chat_context
        ::RubyLLM.context do |config|
          config.mistral_api_key = ENV.fetch('MISTRAL_API_KEY', nil)
        end
      end
    end
  end
end
