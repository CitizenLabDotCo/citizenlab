module Analysis
  module LLM
    class MistralLarge4Low < RubyLLM
      # The model ID as returned by RubyLLM.models.chat_models
      def model
        'mistral-large-4-0'
      end

      def self.family
        'mistral'
      end

      def accuracy
        0.7
      end

      def chat_options
        {
          provider: 'mistral',
          assume_model_exists: true
        }
      end

      # Large 4 always reasons. The API default (`high`) was 2 to 4 times slower than `low`
      # in our tests, without being more accurate.
      def chat_params
        { reasoning_effort: 'low' }
      end

      def chat_context
        ::RubyLLM.context do |config|
          config.mistral_api_key = ENV.fetch('MISTRAL_API_KEY', nil)
        end
      end
    end
  end
end
