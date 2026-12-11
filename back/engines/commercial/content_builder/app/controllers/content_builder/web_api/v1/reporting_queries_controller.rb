# frozen_string_literal: true

module ContentBuilder
  module WebApi
    module V1
      # Answers the reporting query behind one custom block, through the same SQL sandbox
      # the MCP reporting tool uses.
      #
      # A report is a picture of a moment, so an answer is stored against the layout the
      # first time it is asked, and every later read returns that stored answer. Only an
      # admin or a moderator, or the renderer with its scoped token, can fill a
      # snapshot; a reader is served from one or not at all, which is what keeps
      # arbitrary SQL off the citizen-facing path.
      class ReportingQueriesController < ::ApplicationController
        skip_before_action :authenticate_user, only: %i[create]

        def create
          query = params.require(:query).to_s
          layout = find_layout
          # A layout the asker may not see is refused, rather than answered as a
          # question that belongs to no layout.
          raise Pundit::NotAuthorizedError if layout.nil? && params[:layout_id].present?

          # Reading a layout's stored answer is reading the layout; find_layout is
          # what decides whether this user may see it at all.
          authorize(layout, :show?) if layout

          snapshot = layout && QuerySnapshot.find_by(
            layout_id: layout.id, query_hash: QuerySnapshot.hash_for(normalized(query))
          )
          return render_result(snapshot.data, snapshot.executed_at, snapshot: true) if snapshot

          # The custom block renderer's browser has no session, only a token good
          # for this one layout's data, which runs as the person it was minted for.
          # Everyone else has to be an admin or a moderator.
          if scoped_token_permits?(layout)
            asker = ScopedReportingToken.user(params[:reporting_token])
          else
            authorize :reporting_query, policy_class: ReportingQueryPolicy
            asker = current_user
          end

          execute_and_store(query, layout, query_scope(layout, asker))
        rescue McpServer::ReportingQueryRunner::Rejected => e
          render json: { errors: { query: [{ error: 'rejected', detail: e.message }] } },
            status: :unprocessable_entity
        rescue ActiveRecord::StatementInvalid => e
          render json: { errors: { query: [{ error: 'execution_failed', detail: e.message }] } },
            status: :unprocessable_entity
        end

        # Replaces every stored answer this layout holds: the moment the report's editor
        # decides which data it shows from now on.
        #
        # When a query no longer runs, nothing is replaced. For a report, each chart
        # whose query is itself at fault is queued for repair, and the answer says
        # +repairing+: the client refreshes again once the repairs are saved.
        def refresh
          layout = Layout.find(params[:layout_id])
          authorize_editing(layout)
          report = report_for(layout)

          answers, failures = run_each(queries_of(layout), query_scope(layout, current_user))
          if failures.any?
            if report && CustomBlockPolicy.feature_activated? && enqueue_repairs(report, layout, failures)
              return render json: refresh_json(layout, repairing: true)
            end

            return render json: { errors: { base: [failures.values.first.slice(:error, :detail)] } },
              status: :unprocessable_entity
          end

          executed_at = Time.current
          QuerySnapshot.transaction do
            answers.each do |sql, data|
              layout.query_snapshots.find_or_initialize_by(query_hash: QuerySnapshot.hash_for(sql))
                .update!(sql: sql, data: data, executed_at: executed_at)
            end
          end
          ReportBuilder::SideFxReportService.new.after_refresh_data(report, current_user) if report && answers.any?

          render json: refresh_json(layout, refreshed: answers.size, executed_at: answers.any? ? executed_at : nil)
        end

        private

        def refresh_json(layout, refreshed: 0, executed_at: nil, repairing: false)
          {
            data: {
              id: layout.id,
              type: 'query_snapshot_refresh',
              attributes: { refreshed: refreshed, executed_at: executed_at, repairing: repairing }
            }
          }
        end

        # LayoutPolicy only knows the content types UserRoleService#can_moderate? knows,
        # which does not include reports; a report says for itself who may read it and
        # who may edit it.
        def report_for(layout)
          layout.content_buildable if layout&.content_buildable_type == 'ReportBuilder::Report'
        end

        def authorize_editing(layout)
          report = report_for(layout)
          report ? authorize(report, :write?) : authorize(layout, :update?)
        end

        # A report about a project reads that project's rows whoever asks, so its
        # answers are the same for everyone who works on it.
        def query_scope(layout, asker)
          McpServer::QueryScope.for(asker, within: report_for(layout)&.scope_project_ids)
        end

        def scoped_token_permits?(layout)
          return false if layout.nil?

          ScopedReportingToken.permits?(params[:reporting_token], layout_id: layout.id)
        end

        # Scoped, so a layout the user may not see cannot be used to read its answers.
        def find_layout
          return nil if params[:layout_id].blank?

          # A token names exactly one layout and is verified against it, so it stands
          # in for the scope the browser holding it cannot satisfy.
          if ScopedReportingToken.permits?(params[:reporting_token], layout_id: params[:layout_id])
            skip_policy_scope
            return Layout.find_by(id: params[:layout_id])
          end

          layout = Layout.find_by(id: params[:layout_id])
          # The scope drops a report for everyone ReportPolicy::Scope refuses, which is
          # every reader of a published one. ReportPolicy#layout? is the rule the
          # report's own layout endpoint uses.
          report = report_for(layout)
          return policy(report).layout? ? layout : nil if report

          policy_scope(Layout).find_by(id: params[:layout_id])
        end

        # The queries with a stored answer, and those of placed charts that have none:
        # a chart that lost its answer has to be found broken here too.
        def queries_of(layout)
          placed = CustomBlockVersion.where(id: layout.placed_version_ids).pluck(:manifest)
            .flat_map { |manifest| manifest['queries'] || [] }
          (layout.query_snapshots.pluck(:sql) + placed).uniq
        end

        # Goes on after an outdated query, so every chart to repair is known. Stops at
        # any other failure, such as a timeout, which the next query would likely meet too.
        # @return [Array(Hash, Hash)] sql => its new data, and
        #   sql => { error:, detail:, outdated: } for each query that did not run.
        def run_each(queries, scope)
          answers = {}
          failures = {}

          queries.each do |sql|
            answers[sql] = QuerySnapshot.data_for(McpServer::ReportingQueryRunner.run(sql, scope: scope))
          rescue McpServer::ReportingQueryRunner::Rejected => e
            failures[sql] = { error: 'rejected', detail: e.message, outdated: rejected_for_everyone?(sql) }
          rescue ActiveRecord::StatementInvalid => e
            failures[sql] = { error: 'execution_failed', detail: e.message, outdated: QuerySnapshot.outdated?(e) }
            break unless failures[sql][:outdated]
          end

          [answers, failures]
        end

        # A query the sandbox refuses whoever asks names a view that is gone. One it
        # refuses only for this user is not at fault.
        def rejected_for_everyone?(sql)
          McpServer::ReportingQueryRunner.validate!(sql)
          false
        rescue McpServer::ReportingQueryRunner::Rejected
          true
        end

        # Queues a repair of each placed chart that runs an outdated query.
        # @return [Boolean] whether a repair was queued.
        def enqueue_repairs(report, layout, failures)
          outdated = failures.select { |_sql, failure| failure[:outdated] }

          CustomBlockVersion.where(id: layout.placed_version_ids).to_a.count do |version|
            sql = version.queries.find { |query| outdated.key?(query) }
            next false if sql.nil?

            ReportBuilder::RepairBlockJob.perform_once(
              report, version,
              failure: "This query of the chart no longer runs:\n#{sql}\n\n" \
                       "The database answered:\n#{outdated[sql][:detail]}",
              author: current_user
            ).present?
          end.positive?
        end

        def normalized(query)
          McpServer::ReportingQueryRunner.validate!(query)
        end

        def execute_and_store(query, layout, scope)
          sql = normalized(query)
          data = QuerySnapshot.data_for(McpServer::ReportingQueryRunner.run(sql, scope: scope))

          if layout
            snapshot = QuerySnapshot.keep(layout_id: layout.id, sql: sql, data: data)
            return render_result(snapshot.data, snapshot.executed_at, snapshot: true)
          end

          render_result(data, Time.current, snapshot: false)
        end

        def render_result(data, executed_at, snapshot:)
          render json: {
            data: {
              # A digest of the answer, so a resource id is stable for the same data.
              id: Digest::SHA256.hexdigest(data.to_json),
              type: 'reporting_query',
              attributes: {
                columns: data['columns'],
                rows: data['rows'],
                truncated: data['truncated'],
                executed_at: executed_at,
                snapshot: snapshot
              }
            }
          }
        end
      end
    end
  end
end
