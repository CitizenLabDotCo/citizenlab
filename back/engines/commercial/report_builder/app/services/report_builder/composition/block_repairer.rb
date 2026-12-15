# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Repairs one chart block of a report that stopped working, and returns the
    # block version that works.
    #
    # The model is asked which passages of the chart's source to change. Its answer
    # is accepted only if the edited source builds, its queries run and return the
    # same columns as before, and the chart renders. Otherwise the model is told
    # what failed and asked again, up to MAX_ATTEMPTS times.
    #
    # {#repair} does not write the report's layout; {.pin} does. The answers to the
    # queries that were tried are stored for the layout, and the ones it ends up
    # not using go on its next save.
    class BlockRepairer
      # Each attempt is a paid model call and a render.
      MAX_ATTEMPTS = 3

      # Saves a report pinning +repaired+ wherever it pinned +broken+.
      # @param author [User] who the repaired queries run as, and who the edit is by.
      # @return [Boolean] false when the report no longer places +broken+.
      def self.pin(report, broken, repaired, author:)
        layout = report.layout.reload
        return false unless layout.repin(broken, repaired)

        # A reader is only served stored answers, and a save drops those of charts
        # that were not placed yet.
        scope = McpServer::QueryScope.for(author, within: report.scope_project_ids)
        repaired.queries.each do |sql|
          ContentBuilder::QuerySnapshot.fetch(layout_id: layout.id, sql: sql) do
            McpServer::ReportingQueryRunner.run(sql, scope: scope)
          end
        end
        raise ActiveRecord::RecordInvalid, report unless ReportSaver.new(report, author).save

        SideFxReportService.new.after_revise(report, author)
        true
      end

      # @param version [ContentBuilder::CustomBlockVersion] the broken version the
      #   report places. Not necessarily the block's latest.
      # @param author [User] who the queries and renders run as. Must be allowed to
      #   run reporting queries.
      def initialize(version, report:, author:, chat: nil, checker: nil)
        @broken = version
        @report = report
        @author = author
        @locale = report.content_locale(author)
        @query_scope = McpServer::QueryScope.for(author, within: report.scope_project_ids)
        @chat = chat
        @checker = checker || BlockChecker.new(layout: report.layout, author: author, locale: @locale)
        @writer = ChartBlockWriter.new(author, locale: @locale, query_scope: @query_scope)
      end

      # @param failure [String] the error to fix, as it was reported.
      # @return [ContentBuilder::CustomBlockVersion, nil] the repaired version, or
      #   nil when the chart could not be repaired.
      # @raise [BlockChecker::Unavailable] when the renderer could not build or
      #   render the chart at all.
      def repair(failure)
        prompt = RepairInstruction.brief(@broken, failure)

        MAX_ATTEMPTS.times do
          edits = ask(prompt)
          # No edits: the model declined, or its answer could not be read.
          return nil if edits.empty?

          candidate, problem = try(edits)
          return candidate.tap(&:save!) if candidate

          prompt = RepairInstruction.retry_with(problem)
        end

        nil
      end

      private

      # @return [Array<Hash>] the { find:, replace: } pairs the model answered with.
      def ask(prompt)
        reply = chat.ask(prompt).content.to_s
        # The outermost braces, so a code fence or a preamble around the JSON is ignored.
        parsed = JSON.parse(reply[/\{.*\}/m].to_s)
        Array(parsed['edits']).grep(Hash).map { |edit| { find: edit['find'].to_s, replace: edit['replace'].to_s } }
      rescue JSON::ParserError
        []
      end

      # @return [Array] [unsaved version, nil] when the edits are a repair, or
      #   [nil, what failed] when they are not.
      def try(edits)
        candidate = @writer.revision(@broken, edits)
        problem = query_problem(candidate) || render_problem(candidate)
        problem ? [nil, problem] : [candidate, nil]
      rescue ChartBlockWriter::RendererDown => e
        # Not feedback about the edits.
        raise BlockChecker::Unavailable, e.message
      rescue ChartBlockWriter::Rejected => e
        [nil, e.message]
      end

      # The build only parses queries, so they are run here. Each answer is kept
      # for the layout, so the render reads it instead of running the query again.
      def query_problem(candidate)
        # Queries are compared by position, so their number has to stay the same.
        if candidate.queries.size != @broken.queries.size
          return "The chart ran #{@broken.queries.size} queries and must go on running as many, " \
                 "but with these edits it runs #{candidate.queries.size}."
        end

        candidate.queries.each_with_index do |sql, index|
          result = McpServer::ReportingQueryRunner.run(sql, scope: @query_scope)
          ContentBuilder::QuerySnapshot.keep(
            layout_id: @report.layout.id, sql: sql, data: ContentBuilder::QuerySnapshot.data_for(result)
          )
          before = answer_before(index)
          next if before.nil?

          if before.columns.sort != result.columns.sort
            return "Query #{index + 1} returns the columns #{result.columns.join(', ')}. Before it broke it " \
                   "returned #{before.columns.join(', ')}, and the chart must go on showing the same thing."
          end
          if before.rows.any? && result.rows.empty?
            return "Query #{index + 1} returns no rows. Before it broke it returned #{before.rows.size}."
          end
        end
        nil
      rescue McpServer::ReportingQueryRunner::Rejected => e
        "A query of the chart does not run: #{e.message}"
      rescue ActiveRecord::StatementInvalid => e
        # A timeout or a lost connection is not feedback about the edits.
        raise unless ContentBuilder::QuerySnapshot.outdated?(e)

        "A query of the chart does not run: #{e.message}"
      end

      # The answer the layout still holds to the broken version's query at +index+.
      # Nil when it holds none.
      def answer_before(index)
        @report.layout.query_snapshots
          .find_by(query_hash: ContentBuilder::QuerySnapshot.hash_for(@broken.queries[index]))
      end

      def render_problem(candidate)
        outcome = @checker.check(
          @checker.block_target(bundle: candidate.bundle, manifest: candidate.manifest, messages: candidate.messages)
        )
        # Nothing was rendered, so this is not feedback about the edits.
        raise BlockChecker::Unavailable, outcome[:text] if outcome[:unavailable]

        # A check about how the chart looks may have failed before it broke.
        outcome[:broken] ? "Rendered in a browser, the chart failed:\n#{outcome[:text]}" : nil
      end

      def chat
        @chat ||= RubyLLM.chat(model: ReportComposer.model_id, provider: :bedrock, assume_model_exists: true)
          .with_instructions(RepairInstruction.system_prompt)
      end
    end
  end
end
