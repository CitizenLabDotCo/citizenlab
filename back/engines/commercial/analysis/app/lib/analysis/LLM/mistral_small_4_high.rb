module Analysis
  module LLM
    class MistralSmall4High < MistralSmall4
      # Small 4 only reasons when asked.
      def chat_params
        { reasoning_effort: 'high' }
      end
    end
  end
end
