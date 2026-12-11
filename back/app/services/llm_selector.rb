# frozen_string_literal: true

# Service to select the most appropriate and permitted LLM for a given task
class LLMSelector
  LLMFamily = Data.define(:key, :name, :description)
  LLMUseCase = Data.define(:key, :description, :supported_models, :default_model)

  # Value stored in app_configuration ai_providers to indicate automatic selection of model
  AUTO = 'auto'

  FAMILIES = [
    LLMFamily.new(
      key: 'vertex_gemini',
      name: 'Google Gemini (Vertex AI)',
      description: 'Google Gemini models via Vertex AI'
    ),
    LLMFamily.new(
      key: 'azure_openai',
      name: 'Azure OpenAI',
      description: 'OpenAI models via Microsoft Azure OpenAI Service'
    ),
    LLMFamily.new(
      key: 'aws_anthropic',
      name: 'AWS Bedrock Anthropic Claude',
      description: 'Anthropic Claude models via AWS Bedrock'
    ),
    LLMFamily.new(
      key: 'mistral',
      name: 'Mistral',
      description: 'Mistral models via the Mistral API'
    )
  ]

  MODELS = [
    ::Analysis::LLM::GPT4oMini,
    ::Analysis::LLM::GPT4o,
    ::Analysis::LLM::GPT54,
    ::Analysis::LLM::ClaudeHaiku45,
    ::Analysis::LLM::ClaudeSonnet46,
    ::Analysis::LLM::ClaudeOpus46,
    ::Analysis::LLM::Gemini3Pro,
    ::Analysis::LLM::Gemini3Flash,
    ::Analysis::LLM::MistralSmall4,
    ::Analysis::LLM::MistralSmall4High,
    ::Analysis::LLM::MistralLarge4Low
  ]

  USE_CASES = [
    LLMUseCase.new(
      key: 'sensemaking_auto_tagging',
      description: 'Automatic tagging of content in sensemaking',
      supported_models: [::Analysis::LLM::GPT4oMini, ::Analysis::LLM::ClaudeHaiku45, ::Analysis::LLM::Gemini3Flash, ::Analysis::LLM::MistralSmall4],
      default_model: ::Analysis::LLM::GPT4oMini
    ),
    LLMUseCase.new(
      key: 'sensemaking_summarization',
      description: 'Summarization of content in sensemaking',
      supported_models: [::Analysis::LLM::GPT54, ::Analysis::LLM::Gemini3Pro, ::Analysis::LLM::ClaudeOpus46],
      default_model: ::Analysis::LLM::GPT54
    ),
    LLMUseCase.new(
      key: 'sensemaking_comments_summarization',
      description: 'Summarization of the comments on one input in sensemaking',
      supported_models: [::Analysis::LLM::GPT54, ::Analysis::LLM::ClaudeOpus46, ::Analysis::LLM::Gemini3Pro, ::Analysis::LLM::MistralLarge4Low],
      default_model: ::Analysis::LLM::GPT54
    ),
    LLMUseCase.new(
      key: 'wise_voice_detection',
      description: 'Detection of authors with special knowledge (wise voices) in inputs and comments',
      supported_models: [::Analysis::LLM::GPT54, ::Analysis::LLM::ClaudeSonnet46, ::Analysis::LLM::Gemini3Pro, ::Analysis::LLM::MistralLarge4Low],
      default_model: ::Analysis::LLM::GPT54
    ),
    LLMUseCase.new(
      key: 'authoring_assistance_custom_prompt',
      description: 'Answer to a custom prompt in the authoring assistance for an input',
      supported_models: [::Analysis::LLM::GPT54, ::Analysis::LLM::ClaudeSonnet46, ::Analysis::LLM::Gemini3Pro, ::Analysis::LLM::MistralLarge4Low],
      default_model: ::Analysis::LLM::GPT54
    ),
    LLMUseCase.new(
      key: 'toxicity_detection',
      description: 'Detection of toxic content',
      supported_models: [::Analysis::LLM::ClaudeHaiku45, ::Analysis::LLM::GPT4oMini, ::Analysis::LLM::Gemini3Flash, ::Analysis::LLM::MistralSmall4],
      default_model: ::Analysis::LLM::ClaudeHaiku45
    ),
    LLMUseCase.new(
      key: 'field_pii_detection',
      description: 'Detect which form fields collect personal data (PII)',
      # Only models whose chat honours response_schema (see Analysis::LLM::RubyLLM).
      supported_models: [::Analysis::LLM::ClaudeHaiku45, ::Analysis::LLM::Gemini3Flash, ::Analysis::LLM::MistralSmall4],
      default_model: ::Analysis::LLM::ClaudeHaiku45
    ),
    LLMUseCase.new(
      key: '360_input_file_description',
      description: 'Generating descriptions for 360 input files',
      supported_models: [::Analysis::LLM::GPT4o, ::Analysis::LLM::ClaudeSonnet46, ::Analysis::LLM::Gemini3Pro],
      default_model: ::Analysis::LLM::GPT4o
    ),
    LLMUseCase.new(
      key: 'idea_feed_live_topic_model',
      description: 'Automatically manage the tags in the Idea Feed constantly.',
      supported_models: [::Analysis::LLM::ClaudeOpus46, ::Analysis::LLM::Gemini3Pro, ::Analysis::LLM::MistralLarge4Low],
      default_model: ::Analysis::LLM::ClaudeOpus46
    ),
    LLMUseCase.new(
      key: 'idea_feed_live_classification',
      description: 'Classify ideas into existing topics in the Idea Feed constantly.',
      # We use Mistral Small 4 with reasoning here; otherwise, it misses topics on short ideas.
      supported_models: [::Analysis::LLM::ClaudeHaiku45, ::Analysis::LLM::Gemini3Flash, ::Analysis::LLM::MistralSmall4High],
      default_model: ::Analysis::LLM::ClaudeHaiku45
    ),
    LLMUseCase.new(
      key: 'report_generation',
      description: 'Writing a report on a participation project, with its charts',
      # Only Anthropic on Bedrock: the composer drives a tool-calling loop through the
      # Converse API, which the other families are not wired for here.
      supported_models: [::Analysis::LLM::ClaudeSonnet46, ::Analysis::LLM::ClaudeOpus46],
      default_model: ::Analysis::LLM::ClaudeSonnet46
    ),
    LLMUseCase.new(
      key: 'form_sync',
      description: 'Extract handwritten survey responses from scanned PDF forms',
      supported_models: [::Analysis::LLM::ClaudeSonnet46, ::Analysis::LLM::Gemini3Flash, ::Analysis::LLM::MistralLarge4Low],
      default_model: ::Analysis::LLM::ClaudeSonnet46
    ),
    LLMUseCase.new(
      key: 'ai_assistant',
      description: 'In-app AI assistant that proposes changes through tools',
      # Claude only: the Gemini adapter drops parts of the tool schemas.
      supported_models: [::Analysis::LLM::ClaudeSonnet46],
      default_model: ::Analysis::LLM::ClaudeSonnet46
    )
  ]

  def llm_class_for_use_case(use_case_key, app_configuration = AppConfiguration.instance)
    use_case = use_case_by_key!(use_case_key)

    family_key = configured_family_key_for_use_case(use_case, app_configuration)

    return use_case.default_model if family_key.nil? || family_key == AUTO

    selected_model = use_case.supported_models.find { |model_claz| model_claz.family == family_key }
    raise "Configured family #{family_key} for use case #{use_case.key} has no supported models" unless selected_model

    selected_model
  end

  # Clean the app_configuration settings for ai_providers by removing any
  # use cases or families that are not, or no longer in the defined FAMILIES constant.
  # def clean_ai_providers!(app_configuration)
  #   ai_providers_config = app_configuration.settings('core', 'ai_providers')
  #   return if ai_providers_config.blank?

  #   valid_use_case_keys = use_cases.map(&:key)
  #   valid_family_keys = families.map(&:key)

  #   ai_providers_config.each_key do |use_case_key|
  #     if valid_use_case_keys.exclude?(use_case_key)
  #       ai_providers_config.delete(use_case_key)
  #     elsif valid_family_keys.exclude?(ai_providers_config[use_case_key])
  #       ai_providers_config[use_case_key] = AUTO
  #     end
  #   end

  #   app_configuration
  # end

  def clean_ai_providers!(app_configuration)
    config = app_configuration.settings('core', 'ai_providers')
    return if config.blank?

    valid_use_cases = use_cases.to_set(&:key)
    valid_families = families.to_set(&:key)

    config.keep_if { |use_case_key, _| use_case_key.in?(valid_use_cases) }
    config.transform_values! { |family_key| family_key.in?(valid_families) ? family_key : AUTO }
  end

  def use_cases
    USE_CASES
  end

  def families
    FAMILIES
  end

  def use_case_by_key!(use_case_key)
    use_case = use_cases.find { |uc| uc.key == use_case_key }
    raise ArgumentError, "Use case not found: #{use_case_key}" unless use_case

    use_case
  end

  def families_for_use_case(use_case)
    family_keys = use_case.supported_models.filter_map(&:family).uniq

    families.select { |family| family_keys.include?(family.key) }
  end

  private

  def configured_family_key_for_use_case(use_case, app_configuration)
    app_configuration.settings('core', 'ai_providers', use_case.key)
  end
end
