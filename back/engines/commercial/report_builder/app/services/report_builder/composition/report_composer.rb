# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Composes a whole report in the background and without a browser: the model
    # explores the platform's reporting data with real SQL, writes a chart component
    # for each thing worth showing, and lays the whole document out.
    #
    # The tools, all executed here (Tools::DEFINITIONS):
    #   run_reporting_sql_query — real, sandboxed SQL, so the charts and everything the
    #                             text says about the data come from what the model saw,
    #                             not from guesses.
    #   author_chart_block / edit_source — one chart, built, then stored as a custom block.
    #   check                   — what a real browser made of a chart, or of the report.
    #   get_layout / patch_layout — the report itself, built up a patch at a time and
    #                             validated before each one counts.
    #   read_docs               — the longer SDK notes, by topic, when the prompt is not enough.
    #
    # Anything rejected comes back as a tool result the model can correct itself
    # from, which is the whole feedback loop: there is no admin watching. A tool that
    # breaks on our side is reported the same way; nothing a tool does ends the run.
    class ReportComposer
      class ComposeError < StandardError; end

      # Enough rounds to explore the data, write several charts and lay them out,
      # with room for corrections. A run that needs more than this is not converging.
      MAX_ROUNDS = 32

      # A turn's working time, over all its attempts. The round cap bounds the model;
      # this bounds everything else: a slow database or a renderer that hangs must not
      # keep a job going all night. Read between rounds, like the cancel flag.
      MAX_TURN_SECONDS = 60 * 60

      # The whole layout must fit one reply, or the loop degenerates into
      # truncated-rewrite cycles. Same reasoning as the block authoring loop.
      MAX_OUTPUT_TOKENS = 32_768

      # Marks a point up to which the provider may reuse its cached prefix.
      CACHE_POINT = { cache_point: { type: 'default' } }.freeze

      # Comfortably above the longest turn we have measured (about 2.5 minutes).
      HTTP_READ_TIMEOUT_SECONDS = 900
      HTTP_OPEN_TIMEOUT_SECONDS = 10

      # The two conversations of a generation: writing the report, and repairing what
      # the render found.
      COMPOSE_STAGE = 'compose'
      REVIEW_STAGE = 'review'

      # Query results go into the transcript, so they are sampled rather than passed
      # whole: the model needs the shape and the spread, not every row.
      SAMPLE_ROWS = 15

      # @param project [Project] the subject of the report.
      # @param locale [String] the locale the report text is written in.
      # @param phase [Phase, nil] the one phase to report on, for a phase report.
      # @param author [User, nil] who the authored blocks are attributed to.
      # @param run_record [AIAssistant::Run, nil] this run's row. Its messages are
      #   written to the report's conversation as they happen, the versions it writes
      #   point back at it, it carries the cancel flag the loop reads, and its
      #   checkpoint is what a later attempt continues from.
      # @param heartbeat [#call, nil] called with every checkpoint.
      def initialize(
        project, locale:, phase: nil, author: nil, client: nil, layout_record: nil, run_record: nil, heartbeat: nil
      )
        @project = project
        @locale = locale
        @phase = phase
        @author = author
        @client = client
        # The report's own layout row. Only used for checking: a render needs a layout
        # to scope its data token to.
        @layout_record = layout_record
        @run_record = run_record
        @heartbeat = heartbeat
        @recorder = Recorder.new(run_record, author: author)
        @authored_blocks = []
        # What the report held when this run started, and the graph as it stands now.
        @current_layout = nil
        @layout = {}
        # What the model was told and what it said, kept in memory for a caller that has
        # no run record to read it from (the evals). For a chat turn it starts with the
        # history the turn continued from.
        @transcript = []
        @usage = Hash.new(0)
        @stopped_because = 'failed'
        @turn_started_at = nil
        # Kept in the checkpoint: the conversation under way, and how much of each
        # bound earlier attempts used.
        @stage = COMPOSE_STAGE
        @rounds = Hash.new(0)
        @seconds_before = 0.0
        @review_from = nil
        # The nodes this run patched. A turn translates only these: every other text
        # in the report already has its languages, and some were corrected by hand.
        @patched_node_ids = Set.new
      end

      # The run's record: every message in order, and why it stopped.
      attr_reader :transcript, :stopped_because

      # What the run cost: its own rounds, the translation of the layout, and the
      # translation a chart writer paid for on its behalf. Includes the earlier
      # attempts of a resumed run, up to their last checkpoint.
      def usage
        total = @usage.dup
        (@block_writer&.usage || {}).each { |field, count| total[field] += count }
        total
      end

      # Which model wrote this run, for the record.
      def model_name = model_id

      # @param resume [Boolean] continue from the run's checkpoint and recorded
      #   messages, if it has any.
      # @return [Hash] a validated craftjs_json graph.
      # @raise [ComposeError] if no valid layout was produced within MAX_ROUNDS.
      def compose(resume: false)
        start_turn
        history = resume ? restore_checkpoint : []
        claims.show(history)
        nudge = resume_nudge
        if history.any? && @stage == REVIEW_STAGE
          @stopped_because = 'done'
          return localize(keeping(@layout) { review_loop(@layout, continued(history, nudge), prompt: nudge) })
        end

        result = if history.any?
          run_loop(continued(history, nudge), prompt: nudge, patched: @layout.present?)
        else
          run_loop([{ role: 'user', content: [{ text: brief }] }])
        end
        @stopped_because = result[:stopped]
        raise ComposeError, "no report was written (#{result[:stopped]})" if result[:layout].nil?

        # A run that was stopped — out of rounds, out of time, cancelled — did not
        # finish, and a review pass would only spend more of what ran out.
        return localize(result[:layout]) unless result[:stopped] == 'done'

        localize(review(result[:layout]))
      rescue StandardError
        # The charts were authored for a report that never got written — whether the
        # model gave up or the provider threw. Nothing lists a block or can reach one
        # without a report placing it, so they would only sit in the database.
        #
        # Only without a run record: a recorded run may be retried, and the retry needs
        # the charts its checkpoint places.
        discard_authored_blocks if @run_record.nil?
        raise
      end

      # The run writes one locale and the platform may publish in several. This is the
      # last step, so it also covers whatever the review pass changed.
      def localize(layout, node_ids: nil)
        translator = LayoutTranslator.new(locale: @locale, recorder: @recorder)
        translated = translator.call(layout, node_ids: node_ids)
        add_usage(translator.usage)
        translated
      end

      # What has been checked so far proves the report is well-formed, not that it shows
      # anything: a chart can compile, typecheck and query successfully yet come out
      # blank, because nothing has drawn it. Only rendering finds that, so the report
      # is rendered once, and if something really is broken the model gets a bounded
      # chance to fix it.
      REVIEW_ROUNDS = 5

      def review(layout)
        keeping(layout) do
          problems = [render_problems(layout), unnamed_phases(layout)].compact
          next layout if problems.empty?

          @stage = REVIEW_STAGE
          review_loop(layout, [{ role: 'user', content: [{ text: <<~TEXT }] }])
            I checked the report you just wrote.

            #{problems.join("\n\n")}

            Fix what is actually broken with patch_layout and stop. If a failure is not
            worth fixing, say so and stop — do not rewrite the report.
          TEXT
        end
      end

      # One turn of the chat: answer the admin, and change the report if that is what
      # they asked for.
      #
      # @param current_layout [Hash] what the report holds now.
      # @param instruction [String] what the admin just asked.
      # @param history [Array<Hash>] the conversation so far, as Messages.history
      #   shapes it: every earlier turn with its tool calls and results.
      # @return [Hash] { layout: Hash or nil when nothing changed, reply: String }
      def revise(current_layout:, instruction:, history: [])
        start_turn
        @current_layout = current_layout
        @layout = current_layout || {}
        # Charts already in the report stay placeable; the model keeps what it keeps.
        # So do charts an earlier run wrote but never placed — this turn continues it.
        @authored_blocks |= block_ids_in(current_layout) | blocks_from_earlier_runs
        claims.show(history)
        # What the report already says and what the admin asks for are theirs to keep:
        # the checks are on what this turn adds.
        [instruction, *ReportText.texts(@layout)].each { |text| claims.accept(text) }

        messages = history + [{ role: 'user', content: [{ text: revision_turn(instruction, history.empty?) }] }]
        result = run_loop(messages, allow_answer_only: true)
        @stopped_because = result[:stopped]
        # Only what this turn rewrote. A patch replaces a node whole, so a text it
        # touched comes back in one language and needs the others; a text it left
        # alone already has them.
        result[:layout] &&= localize(result[:layout], node_ids: @patched_node_ids)
        result.slice(:layout, :reply)
      end

      private

      # A renderer that is down has said nothing about the report, so there is nothing
      # to repair and a repair conversation is paid rounds spent on no information.
      def render_problems(layout)
        return nil if checker.nil?

        outcome = checker.check(checker.layout_target(layout))
        return nil if !outcome[:error] || outcome[:unavailable]

        "I rendered the report. Some checks failed:\n\n#{outcome[:text]}"
      end

      # A phase the report never names is a phase its reader cannot tell was left out.
      # Only a whole-project report owes every phase a mention.
      def unnamed_phases(layout)
        return nil if @phase

        written = ReportText.texts(layout).join(' ').downcase
        missing = context.phase_titles.reject { |title| written.include?(title.downcase) }
        return nil if missing.empty?

        <<~TEXT.strip
          These phases are not named anywhere in the report: #{missing.join('; ')}.
          Every phase gets at least one sentence under its own name: what it was, when
          it ran and what came out of it, or that its results are not on the platform.
          Add that sentence where it belongs. If a phase is covered under another
          name, use the name it has on the platform.
        TEXT
      end

      # Separate from the render that opens it, so a resumed run can re-enter the
      # review without rendering again.
      def review_loop(layout, messages, prompt: messages.last)
        # "Not worth fixing" is an answer here, not a model that stopped short: without
        # this the loop would nudge it to use the tools for every remaining round.
        result = run_loop(messages, prompt: prompt, allow_answer_only: true, max_rounds: REVIEW_ROUNDS)

        # Running out of review rounds is the bound working, not the report failing;
        # the clock and the cancel flag are the only ways a review changes the verdict.
        @stopped_because = result[:stopped] if %w[timeout cancelled].include?(result[:stopped])
        result[:layout] || layout
      end

      # What fails in the review is that pass, not the report: most likely a provider
      # error, since the client does not retry. The report was written and validated
      # before it, so it is kept and the run is still done. Nothing else would surface
      # the error.
      def keeping(layout)
        yield
      rescue StandardError => e
        ErrorReporter.report(e)
        layout
      end

      # @param messages [Array<Hash>] the conversation so far, ending on the prompt
      #   this loop answers. Only that prompt is new: anything before it is on record.
      # @param prompt [Hash] that prompt, when the last message holds more than it.
      # @param max_rounds [Integer] for the whole run, earlier attempts included.
      # @param patched [Boolean] whether an earlier attempt already patched the report.
      # @return [Hash] { layout:, reply:, stopped: } — stopped is one of
      #   AIAssistant::Run::STOP_REASONS; the caller decides what it means.
      def run_loop(messages, prompt: messages.last, allow_answer_only: false, max_rounds: MAX_ROUNDS, patched: false)
        reply = nil
        prompt_row = @recorder.record(prompt)
        # A resume into the review reads the record from here, not from the brief.
        @review_from ||= prompt_row&.id if @stage == REVIEW_STAGE

        [max_rounds - @rounds[@stage], 0].max.times do
          return finish(patched, reply, 'cancelled') if cancel_requested?
          return finish(patched, reply, 'timeout') if turn_over?

          checkpoint!
          response = converse(messages)
          record_usage(response)
          @rounds[@stage] += 1
          assistant = Messages.serialize(response.output.message)
          add(messages, assistant, usage: response.usage)
          reply = Messages.assistant_text(assistant) || reply

          calls = Messages.tool_calls(assistant)

          # A reply cut off by the token limit still carries the tool call it had
          # started writing, and that fragment parses. Running it would act on half
          # an argument: a truncated layout is indistinguishable from a layout with
          # most of the report deleted, and the model would then be told its own
          # good work was invalid. Answer the truncation instead.
          if response.stop_reason.to_s == 'max_tokens'
            add(messages, truncation_response(calls))
            next
          end

          if calls.empty?
            # Nothing left to do is how a turn ends. Ending one without having written
            # anything is only an answer in the chat; asked to generate a report, it
            # means the model stopped short, and a nudge costs less than a failed run.
            done = response.stop_reason.to_s == 'end_turn' && (patched || allow_answer_only)
            return finish(patched, reply, 'done') if done

            add(messages, nudge(response.stop_reason))
            next
          end

          # Recorded as each tool returns, not at the end of the round: a run killed
          # mid-round is replayed from the record, and a call with no result reads as
          # one that never ran.
          outcomes = calls.map do |call|
            outcome = execute(call)
            @recorder.record_tool_result(call[:id], outcome)
            [call, outcome]
          end
          patched ||= outcomes.any? { |_call, outcome| outcome[:patched] }

          messages << Messages.results_message(outcomes)
        end

        # Out of rounds. Every patch was validated before it landed, so what is here
        # is a real report, just possibly an unfinished one — and an unfinished report
        # the admin can edit beats throwing away the whole run.
        finish(patched, reply, 'round_cap')
      ensure
        # Appended, not assigned: the review pass is a second conversation in the same
        # run, and the record has to hold both.
        @transcript.concat(messages)
      end

      def add(messages, message, usage: nil)
        messages << message
        @recorder.record(message, usage: usage)
      end

      def start_turn
        @turn_started_at = Process.clock_gettime(Process::CLOCK_MONOTONIC)
      end

      def turn_over?
        return false if @turn_started_at.nil?

        seconds_spent > MAX_TURN_SECONDS
      end

      # Over all attempts. Time between attempts is not counted.
      def seconds_spent
        @seconds_before + (Process.clock_gettime(Process::CLOCK_MONOTONIC) - @turn_started_at)
      end

      # What a later attempt needs to continue this run. Kept on the run row, because
      # saving the report itself mid-run would publish a half-built one.
      #
      # Raises on failure: a resume replays the recorded patches, so the run must not
      # go on with a patch the checkpoint does not hold.
      def checkpoint!
        return if @run_record.nil?

        @run_record.update!(
          checkpoint: (@run_record.checkpoint || {}).merge(
            'layout' => @layout,
            'current_layout' => @current_layout,
            'phase' => @stage,
            'rounds' => @rounds,
            'seconds' => seconds_spent.round(1),
            'usage' => usage,
            'review_from' => @review_from
          ),
          # Forced, so the row is touched even when nothing above changed.
          updated_at: Time.current
        )
        @heartbeat&.call
      end

      # @return [Array<Hash>] the recorded conversation to continue. Empty when there
      #   is nothing to continue from.
      def restore_checkpoint
        state = @run_record&.checkpoint
        return [] if state.blank?

        @layout = state['layout'] || {}
        @rounds.merge!(state['rounds'] || {})
        @seconds_before = state['seconds'].to_f
        # A killed attempt cannot report what it cost.
        add_usage((state['usage'] || {}).transform_values(&:to_i))
        @review_from = state['review_from']
        # Without its first message on record the review cannot be replayed, so the
        # run is reviewed afresh.
        @stage = state['phase'] == REVIEW_STAGE && @review_from ? REVIEW_STAGE : COMPOSE_STAGE
        # The model may only place, and the final cleanup only delete, what is in
        # this list.
        @authored_blocks |= blocks_from_this_run

        history = Messages.history(recorded_messages.to_a)
        return history if history.any? || @stage == COMPOSE_STAGE

        @stage = COMPOSE_STAGE
        Messages.history(recorded_messages.to_a)
      end

      # Turns must alternate. A recorded conversation can end on tool results, which
      # are a user turn, and the nudge then joins that turn.
      def continued(history, nudge)
        last = history.last
        return history + [nudge] unless last[:role] == 'user'

        history[0..-2] + [last.merge(content: last[:content] + nudge[:content])]
      end

      # The review is a conversation of its own, starting at its prompt.
      def recorded_messages
        rows = @run_record.replayed_messages
        return rows unless @stage == REVIEW_STAGE

        first = @run_record.messages.find_by(id: @review_from)
        first ? rows.where(position: first.position..) : rows.none
      end

      # Not in the system prompt, which stays the same for every report so that the
      # provider can cache it.
      def resume_nudge
        left = [(@stage == REVIEW_STAGE ? REVIEW_ROUNDS : MAX_ROUNDS) - @rounds[@stage], 0].max
        { role: 'user', content: [{ text: <<~TEXT }] }
          This run was interrupted and is now continuing. The report is as your last
          successful patch_layout left it, and the charts you stored are still there.

          - A tool call answered as interrupted may or may not have taken effect. Call
            get_layout before you rely on one.
          - The screenshots of earlier checks are gone. What those checks said still
            stands, so only check again what you are about to change.
          - You have #{left} rounds left. Carry on from where you stopped; do not start over.
        TEXT
      end

      # The admin pressed stop. Read fresh each time: the flag is set by a web request
      # while this job is running.
      def cancel_requested?
        return false if @run_record.nil?

        @run_record.reload.cancel_requested?
      end

      def record_usage(response)
        reported = response.usage
        return if reported.nil?

        %i[input_tokens output_tokens cache_read_input_tokens cache_write_input_tokens].each do |field|
          @usage[field.to_s] += reported.respond_to?(field) ? reported.public_send(field).to_i : 0
        end
      end

      # Work the run paid for that the loop did not do itself, so the figure the run
      # records is the whole bill.
      def add_usage(counts)
        counts.each { |field, count| @usage[field] += count }
      end

      def finish(patched, reply, stopped)
        return { layout: nil, reply: reply, stopped: stopped } unless patched

        # A run cut short had not finished choosing what to place, and the next turn
        # continues from its charts. Only a run that ended of its own accord tidies up.
        discard_unplaced_blocks(@layout) unless ::AIAssistant::Run::STOPPED_EARLY.include?(stopped)
        { layout: @layout, reply: reply, stopped: stopped }
      end

      def block_ids_in(layout) = UnplacedBlocks.block_ids_in(layout)

      def blocks_from_this_run
        ContentBuilder::CustomBlockVersion.where(run_id: @run_record.id).distinct.pluck(:custom_block_id)
      end

      # Every chart an earlier run wrote for this report, placed or not: a version
      # records the run that wrote it, and the runs of a report share its conversation.
      # This run's own charts are left out, or the cleanup below could never reach them.
      def blocks_from_earlier_runs
        return [] if @run_record.nil?

        earlier_runs = ::AIAssistant::Run.where(conversation_id: @run_record.conversation_id)
          .where.not(id: @run_record.id)
        ContentBuilder::CustomBlockVersion
          .where(run_id: earlier_runs.select(:id))
          .distinct
          .pluck(:custom_block_id)
      end

      def discard_authored_blocks
        ContentBuilder::CustomBlock
          .where(id: @authored_blocks - block_ids_in(@current_layout))
          .destroy_all
      end

      # A run often authors a chart it then improves on. Only what the layout points
      # at is part of the report; the rest would sit in the block library forever.
      # A turn clears up after itself and no further: a copy of this report places the
      # same block ids, so a chart this report has dropped may still be the one a copy
      # shows. Nothing else deletes a block, so leaving those is the whole guarantee.
      def discard_unplaced_blocks(layout)
        UnplacedBlocks.discard(@authored_blocks - blocks_from_earlier_runs, layouts: [layout, @current_layout])
      end

      # A tool that fails on our side is a tool result, not an exception: the model is
      # told, and decides whether to try again or go on without it. The handlers rescue
      # what they can explain; this catches what they cannot.
      def execute(call)
        outcome = begin
          handle(call)
        rescue StandardError => e
          ErrorReporter.report(e, extra: { tool: call[:name] })
          {
            error: true,
            text: "#{call[:name]} failed on our side (#{e.class}). Try it once more; if it " \
                  'fails again, carry on without it.'
          }
        end

        # Before the result is recorded, so a patch on record is always in the
        # checkpoint. Outside the rescue, so a failed checkpoint ends the attempt.
        checkpoint! if outcome[:patched]
        outcome
      end

      def handle(call)
        input = call[:input].is_a?(Hash) ? call[:input] : {}
        case call[:name]
        when 'run_reporting_sql_query' then run_query(input['query'])
        when 'author_chart_block' then author_block(input)
        when 'edit_source' then edit_block(input)
        when 'check' then check(input)
        when 'get_layout' then read_layout
        when 'patch_layout' then patch_layout(input)
        when 'read_docs' then read_docs(input['topic'])
        else { error: true, text: "Unknown tool '#{call[:name]}'." }
        end
      end

      def read_docs(topic)
        text = Docs.read(topic)
        return { text: text } if text

        { error: true, text: "No notes on '#{topic}'. The topics are: #{Docs.topics.join(', ')}." }
      end

      def run_query(query)
        result = McpServer::ReportingQueryRunner.run(query.to_s, scope: query_scope)
        sample = result.rows.first(SAMPLE_ROWS)
        note = result.rows.size > SAMPLE_ROWS ? " (showing the first #{SAMPLE_ROWS})" : ''

        text = "#{result.rows.size} row(s)#{note}.\ncolumns: #{result.columns.join(', ')}\n#{sample.to_json}"
        claims.see(text)
        { text: text }
      rescue McpServer::ReportingQueryRunner::Rejected => e
        { error: true, text: e.message }
      rescue ActiveRecord::StatementInvalid => e
        { error: true, text: "The query failed to run: #{e.message}" }
      end

      # The reported project's rows, for an admin as for a moderator, so a report holds
      # the same data whoever asked for it; and none at all for an author who may not
      # read that project. Resolved once, so a run does not change scope part-way.
      def query_scope
        @query_scope ||= McpServer::QueryScope.for(@author, within: [@project.id])
      end

      def author_block(input)
        result = block_writer.create(
          title: input['title'],
          source: input['source'],
          config_schema: input['config_schema'],
          messages: input['messages'],
          explanation: input['explanation']
        )
        @authored_blocks << result.block_id

        # A caption makes claims like any sentence of the report, and is read first.
        notes = claims.notes(ReportText.strings(input['messages']))
        { text: ["Stored. Place it with #{placement(result)}.", *notes].join("\n\n") }
      rescue ChartBlockWriter::Rejected => e
        { error: true, text: e.message }
      end

      # An edit writes a new version, so the node has to be repointed at it; saying so
      # here is what stops the report still showing the one that was just fixed.
      def edit_block(input)
        block_id = input['block_id'].to_s
        unless @authored_blocks.include?(block_id)
          return { error: true, text: "No block #{block_id} was authored in this run." }
        end

        result = block_writer.edit(
          block_id: block_id, find: input['find'].to_s, replace: input['replace'].to_s,
          explanation: input['explanation']
        )

        { text: "Edited. The chart is now #{placement(result)} — patch the node that places it." }
      rescue ChartBlockWriter::Rejected => e
        { error: true, text: e.message }
      end

      def placement(result)
        %({"blockId":"#{result.block_id}","version":#{result.version_number}})
      end

      def block_writer
        @block_writer ||= ChartBlockWriter.new(
          @author, locale: @locale, run_id: @run_record&.id, recorder: @recorder,
          query_scope: query_scope
        )
      end

      # Rendering the report, one part of it, or one chart, and reporting what the
      # browser saw.
      def check(input)
        return { error: true, text: 'Checking is not available in this run.' } if checker.nil?

        screenshot = input['include_screenshot'] == true
        block_id = input['block_id'].presence
        node_id = input['node_id'].presence

        if block_id
          version = authored_version(block_id)
          return { error: true, text: "No block #{block_id} was authored in this run." } if version.nil?

          target = checker.block_target(
            bundle: version.bundle,
            manifest: version.manifest,
            messages: version.messages,
            config: input['config'] || {}
          )
        elsif node_id
          subgraph = Craftjs::Subgraph.extract(@layout, node_id)
          return { error: true, text: "There is no node #{node_id} in the report." } if subgraph.nil?

          target = checker.layout_target(subgraph)
        else
          target = checker.layout_target(@layout)
        end

        checker.check(target, screenshot: screenshot)
      end

      def authored_version(block_id)
        return nil unless @authored_blocks.include?(block_id)

        ContentBuilder::CustomBlock.find_by(id: block_id)&.latest_version
      end

      def checker
        return nil if @layout_record.nil?

        @checker ||= BlockChecker.new(layout: @layout_record, author: @author, locale: @locale)
      end

      def read_layout
        return { text: 'The report is empty. Your first patch_layout must include ROOT.' } if @layout.empty?

        { text: "#{Craftjs::LayoutSummary.text(@layout)}\n\nraw:\n#{@layout.to_json}" }
      end

      # A sparse patch, merged into the report as it stands: the same shape
      # McpServer::Tools::UpdateProjectLayout uses, which is proven with real models.
      #
      # Patching rather than resending the whole graph is what keeps a report of any
      # size within one reply: the model writes a section at a time instead of
      # re-emitting every node it has already written each time it adds one.
      def patch_layout(input)
        nodes = patch_nodes(input['nodes'])
        return { error: true, text: UNREADABLE_NODES } if nodes.nil?

        graph = Craftjs::LayoutPatcher.patch(
          @layout, nodes: nodes, delete_node_ids: input['delete_node_ids']
        )

        result = Craftjs::LayoutValidator.validate(
          graph, widget_specs: widget_specs, convention_scope: nodes.keys
        )
        return { error: true, text: result.message } unless result.valid?

        missing = missing_versions(nodes)
        return { error: true, text: missing } if missing

        written = ReportText.texts(nodes)
        invented = claims.refusal(written)
        return { error: true, text: invented } if invented

        @layout = graph
        @patched_node_ids.merge(nodes.keys)
        {
          patched: true,
          text: ["Patched. The report now reads:\n#{Craftjs::LayoutSummary.text(@layout)}", *claims.notes(written)]
            .join("\n\n")
        }
      rescue Craftjs::LayoutPatcher::PatchError => e
        { error: true, text: e.message }
      end

      UNREADABLE_NODES = <<~TEXT.squish
        Nothing was changed. nodes arrived as text that is not valid JSON, most likely
        because of a bare double quotation mark inside a text. Send nodes as an object
        of node id to node, a section at a time rather than the whole report, and
        write the quotation marks around a quote as “ and ”.
      TEXT

      # A model sometimes sends the object as the JSON text of it.
      def patch_nodes(nodes)
        nodes = JSON.parse(nodes) if nodes.is_a?(String)
        (nodes || {}).deep_stringify_keys if nodes.nil? || nodes.is_a?(Hash)
      rescue JSON::ParserError
        nil
      end

      # The validator pins blockId to the charts of this run; the version number is
      # the other half of the pin, and a number that was never written renders nothing.
      def missing_versions(nodes)
        problems = nodes.filter_map do |id, node|
          # ROOT's type is the plain string "div"; only widget nodes carry a Hash.
          next unless node.is_a?(Hash) && node['type'].is_a?(Hash) && node['type']['resolvedName'] == 'CustomBlock'

          block_id = node.dig('props', 'blockId')
          number = node.dig('props', 'version')
          next if ContentBuilder::CustomBlockVersion.exists?(custom_block_id: block_id, number: number)

          latest = ContentBuilder::CustomBlock.find_by(id: block_id)&.latest_version&.number
          "node #{id} places block #{block_id} at version #{number.inspect}, which does not exist" \
            "#{latest ? " (the latest is #{latest})" : ''}"
        end
        return nil if problems.empty?

        "Nothing was changed.\n#{problems.join("\n")}"
      end

      def claims
        @claims ||= ClaimChecks.new(@project, context.to_prompt_text, locale: @locale)
      end

      def client
        @client ||= Aws::BedrockRuntime::Client.new(
          region: ENV.fetch('AWS_TOXICITY_DETECTION_REGION', 'eu-central-1'),
          # One turn writes a whole report layout, which takes minutes. The SDK's
          # default read timeout is 60 seconds and cuts the model off mid-reply.
          http_read_timeout: HTTP_READ_TIMEOUT_SECONDS,
          http_open_timeout: HTTP_OPEN_TIMEOUT_SECONDS,
          # A retry re-sends the whole transcript, so a hung request must not be sent
          # three more times behind our back. The job decides whether to try again.
          # retry_limit only counts in the SDK's legacy retry mode and max_attempts only
          # in the standard one, which became the default; both keep it to one attempt.
          retry_limit: 0,
          max_attempts: 1
        )
      end

      # Which model writes reports is a platform setting like every other AI feature,
      # not an environment variable only this engine knows about.
      def model_id
        @model_id ||= LLMSelector.new.llm_class_for_use_case('report_generation').new.model
      end

      def converse(messages)
        client.converse(
          model_id: model_id,
          # System prompt and tool list are the same on every round, so they are
          # marked once and read from the provider's cache after the first call.
          system: [{ text: system_prompt }, CACHE_POINT],
          messages: Messages.to_provider(cached(messages)),
          tool_config: { tools: Tools::DEFINITIONS + [CACHE_POINT] },
          inference_config: { max_tokens: MAX_OUTPUT_TOKENS }
        )
      end

      # One moving mark at the end of the transcript: each round reads the prefix the
      # round before it wrote. It is never stored in +messages+, because marks left
      # behind would pile up past the handful a provider allows.
      def cached(messages)
        last = messages.last
        return messages if last.nil? || last[:role] != 'user'

        messages[0..-2] + [last.merge(content: last[:content] + [CACHE_POINT])]
      end

      # The model replied without calling a tool. A reply cut off by the output
      # limit needs different advice from one that just talked instead of acting.
      # Bedrock rejects the next request unless every tool call in the last assistant
      # message is answered, so a truncated reply that started a tool call is answered
      # call by call rather than with a plain message.
      def truncation_response(calls)
        outcome = {
          error: true,
          text: 'Your reply was cut off by the output token limit, so this call was not run. ' \
                'Send less in one call. For patch_layout that means fewer nodes: a patch can ' \
                'be as small as one section, and you can send as many patches as you need.'
        }

        return nudge('max_tokens') if calls.empty?

        { role: 'user', content: calls.map { |call| Messages.tool_result(call[:id], outcome) } }
      end

      def nudge(stop_reason)
        text = if stop_reason.to_s == 'max_tokens'
          'Your reply was cut off by the output token limit. Write less per tool call: ' \
            'a shorter block, or a smaller part of the layout. Then call the tool again.'
        else
          'Do not reply with text. Use the tools: explore with run_reporting_sql_query, ' \
            'write charts with author_chart_block, and build the report with patch_layout.'
        end

        { role: 'user', content: [{ text: text }] }
      end

      def context
        @context ||= ProjectContext.new(@project, locale: @locale, phase: @phase)
      end

      # A CustomBlock node may only point at a block authored in this conversation.
      def widget_specs
        Craftjs::WidgetSpecs.with_allowed_ids('blockId' => @authored_blocks)
      end

      # The first thing the model is told about this report. In the user turn rather
      # than the system prompt, so the system prompt is the same bytes for every report
      # on the platform and the provider's cache carries across them.
      def brief
        <<~TEXT
          Generate the report.

          ## Project context

          #{context.to_prompt_text}
        TEXT
      end

      # In the chat the model is editing something that already exists, and the admin
      # is waiting: the instructions change from "write a report" to "change this one".
      # In the user turn, with the report as it stands: the layout changes every turn,
      # and anything that changes belongs after the cached prefix, not in it.
      def revision_turn(instruction, first_turn)
        <<~SECTION
          #{first_turn ? "## Project context\n\n#{context.to_prompt_text}\n" : "Today: #{context.today.iso8601}.\n"}
          ## You are editing an existing report

          The admin is talking to you about the report below. Do what they ask and nothing
          more: this is their document, not a draft for you to improve.

          - Changing something means patch_layout with just the nodes you are changing.
            Everything you do not send stays exactly as it is, so never re-send a node you
            are not editing.
          - Moving or reordering means sending the parent with its `nodes` array changed,
            and nothing else about it.
          - Removing something means its id in delete_node_ids. Its children go with it.
          - Adding a chart means author_chart_block first, then a patch that places it.
            Explore with run_reporting_sql_query if you need to know what the data holds.
          - If they only asked a question, answer it in one or two sentences and call no
            tools at all.
          - A change of tone, length or wording is theirs to ask for, however unusual:
            make it, and keep every fact and figure as it is. Text they give you goes
            in as they wrote it.
          - How the report looks is theirs to decide too. When they name a colour for
            the charts, by name or by code, use exactly that colour in every chart
            they mean, with edit_source, even though you would have kept the
            organisation's own. Say so once if a colour will be hard to read in
            print, and still make the change.
          - Talk about the report, never about how it is built: no code, no names of
            components, settings or tokens in a reply. If part of what they ask for
            cannot be changed here, say which part in their words, and do the rest.
          - When they ask for something this chat cannot do, say what you can do
            instead in their terms. For a report written again from the start, they
            can generate a new report from the project. Never mention sessions,
            instructions, skills or tools.
          - Always finish with one or two plain sentences saying what you changed. No
            markdown, no lists, no code.

          ### The report as it is now

          #{@current_layout.to_json}

          ### The admin says

          #{instruction}
        SECTION
      end

      def system_prompt
        @system_prompt ||= SystemPrompt.new(locale: @locale).text
      end
    end
  end
end
