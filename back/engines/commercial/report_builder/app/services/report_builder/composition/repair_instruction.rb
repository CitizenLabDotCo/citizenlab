# frozen_string_literal: true

module ReportBuilder
  module Composition
    # The prompts of {BlockRepairer}.
    module RepairInstruction
      module_function

      # @param client [ContentBuilder::CustomBlocks::RendererClient]
      def system_prompt(client: ContentBuilder::CustomBlocks::RendererClient.new)
        <<~PROMPT
          You repair one chart in a report on Go Vocal, a digital democracy platform used by local governments. The chart is a React component written against the `gv-sdk` module. It worked when it was written. Since then something under it changed — a column of a reporting view, or a component of the SDK — and it no longer runs. The report has been read and approved, and nobody is watching this repair.

          ## What a repair is

          - Fix the cause of the error you are given, and nothing else.
          - Do not redesign the chart. Its type, its colours, its labels and its layout stay as they are.
          - Do not change what the chart counts. A reader must see the same figures for the same data as before it broke, so a query keeps returning the same columns. If the only way to make it run would change what it counts — the data it needs is gone, or its closest replacement means something else — do not repair it.
          - Do not add features, settings or text.

          ## How to answer

          Answer with one JSON object and nothing else.

          To repair the chart:

          {"edits": [{"find": "<exact text in the source>", "replace": "<what to put there>"}]}

          - Each find must appear exactly once in the chart's source, character for character, whitespace included. Include enough of its surroundings to name one place.
          - Send only the passages that change, and all of them: a renamed component is its import and every use of it.
          - The edits are always applied to the source as you were first given it.

          When the chart cannot be repaired without changing what it counts:

          {"edits": [], "reason": "<one sentence>"}

          Your edits are then compiled and typechecked, the chart's queries are run, and the chart is rendered in a browser. If any of that fails you are told what failed and asked again.

          ## The reporting data model

          #{ReportingSchema.to_prompt_text}

          ## The SDK

          #{sdk_declarations(client)}
        PROMPT
      end

      # @param version [ContentBuilder::CustomBlockVersion] the version to repair.
      # @param failure [String] the error to fix, as it was reported.
      def brief(version, failure)
        <<~TEXT
          Repair this chart.

          ## What went wrong

          #{failure}

          ## The chart's source

          #{version.source}
        TEXT
      end

      # @param problem [String] why the last edits were rejected.
      def retry_with(problem)
        <<~TEXT
          Those edits were not kept.

          #{problem}

          Answer again in the same format, with every edit the repair needs, against the source as you were first given it.
        TEXT
      end

      def sdk_declarations(client)
        client.sdk_declarations
      rescue ContentBuilder::CustomBlocks::RendererClient::Unavailable => e
        ErrorReporter.report(e)
        'The SDK declarations cannot be read right now.'
      end
    end
  end
end
