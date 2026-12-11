# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'ReportingQueries' do
  explanation <<~DESC
    Answers the query behind one generated chart.

    A report is a picture of a moment: the first time a question is asked of a layout
    the answer is stored, and every later read returns that stored answer. Only an
    admin or a moderator, or the renderer rendering a block with its scoped token,
    can fill a snapshot, so no reader ever causes SQL to run.
  DESC

  before do
    set_api_content_type
    SettingsService.new.activate_feature!('llm_reporting')

    # Execution belongs to McpServer::ReportingQueryRunner and is specced there. Here
    # the subject is what surrounds it: which answers are stored, which are re-used,
    # and who is allowed to cause one. Validation stays real, because normalising the
    # SQL is what decides whether two questions are the same question.
    allow(McpServer::ReportingQueryRunner).to receive(:run) do |query, scope:|
      McpServer::ReportingQueryRunner.validate!(query, scope: scope)
      McpServer::ReportingQueryRunner::Result.new(
        columns: ['contributions'], rows: [{ 'contributions' => 42 }], truncated: false
      )
    end
  end

  let(:layout) { create(:layout) }
  let(:sql) { 'SELECT count(*) AS contributions FROM reporting_contributions' }

  post 'web_api/v1/reporting_queries' do
    parameter :query, 'A single SELECT over the reporting views.', required: true
    parameter :layout_id, 'The layout the question belongs to. Without it the query runs live.'
    parameter :reporting_token, 'A scoped token, for the renderer rendering a block.'

    let(:query) { sql }
    let(:layout_id) { layout.id }

    context 'when admin' do
      before { admin_header_token }

      example 'Run a query and store the answer against the layout' do
        do_request(query: sql, layout_id: layout.id)

        assert_status 200
        expect(response_data[:attributes][:columns]).to eq ['contributions']
        expect(response_data[:attributes][:rows]).to eq [{ contributions: 42 }]
        expect(response_data[:attributes][:snapshot]).to be true
        expect(layout.query_snapshots.count).to eq 1
      end

      example 'Answer a repeated question from the stored answer', document: false do
        do_request(query: sql, layout_id: layout.id)
        stored = layout.query_snapshots.sole

        # A second ask must not execute again, or the report would move under the admin.
        expect(McpServer::ReportingQueryRunner).not_to receive(:run)
        do_request(query: sql, layout_id: layout.id)

        assert_status 200
        expect(response_data[:attributes][:snapshot]).to be true
        expect(layout.query_snapshots.sole.id).to eq stored.id
      end

      example 'Whitespace does not fork a stored answer', document: false do
        do_request(query: sql, layout_id: layout.id)
        do_request(query: "SELECT   count(*)   AS contributions\nFROM reporting_contributions", layout_id: layout.id)

        expect(layout.query_snapshots.count).to eq 1
      end

      example 'Run a query live when it belongs to no layout', document: false do
        do_request(query: sql, layout_id: nil)

        assert_status 200
        expect(response_data[:attributes][:snapshot]).to be false
        expect(ContentBuilder::QuerySnapshot.count).to eq 0
      end

      example '[error] Try to run a query the SQL sandbox refuses', document: false do
        do_request(query: 'SELECT email FROM users', layout_id: layout.id)

        assert_status 422
        expect(json_response_body[:errors][:query].first[:error]).to eq 'rejected'
      end
    end

    # Whether a moderator may ask is the policy's business; which rows the answer
    # holds is the scope's.
    context 'when moderator' do
      let(:project) { create(:project) }

      before { header_token_for create(:project_moderator, projects: [project]) }

      example 'Run a query over the projects the moderator moderates', document: false do
        do_request(query: sql, layout_id: nil)

        assert_status 200
        expect(McpServer::ReportingQueryRunner)
          .to have_received(:run).with(anything, scope: McpServer::QueryScope.new(project_ids: [project.id]))
      end

      example '[error] Try to read an admin-only view', document: false do
        do_request(query: 'SELECT count(*) FROM reporting_staff_activities', layout_id: nil)

        assert_status 422
        expect(json_response_body[:errors][:query].first[:error]).to eq 'rejected'
      end
    end

    context 'when resident' do
      before { header_token_for create(:user) }

      example '[error] Try to run a query', document: false do
        do_request(query: sql, layout_id: nil)

        assert_status 401
      end
    end

    context 'when visitor' do
      example 'Read the stored answer of a layout' do
        create(
          :query_snapshot,
          layout: layout,
          sql: McpServer::SqlSandboxer.validate(sql).normalized_sql,
          data: { 'columns' => ['contributions'], 'rows' => [{ 'contributions' => 7 }], 'truncated' => false }
        )

        do_request(query: sql, layout_id: layout.id)

        assert_status 200
        expect(response_data[:attributes][:rows]).to eq [{ contributions: 7 }]
        expect(response_data[:attributes][:snapshot]).to be true
      end

      # The whole point of storing answers: a reader is served one or served nothing.
      example '[error] Try to make a query run that was never stored' do
        do_request(query: sql, layout_id: layout.id)

        assert_status 401
        expect(ContentBuilder::QuerySnapshot.count).to eq 0
      end

      example '[error] Try to run a query with no layout at all', document: false do
        do_request(query: sql, layout_id: nil)

        assert_status 401
      end
    end

    # The layout of a report is outside LayoutPolicy::Scope for everyone
    # ReportPolicy::Scope refuses, which is every reader of a published report. The
    # report's own rule is what decides here.
    context 'when the layout belongs to a published phase report' do
      let(:report) { create(:report, :visible, phase: create(:phase)) }
      let(:layout) { report.layout }

      before do
        create(
          :query_snapshot,
          layout: layout,
          sql: McpServer::SqlSandboxer.validate(sql).normalized_sql,
          data: { 'columns' => ['contributions'], 'rows' => [{ 'contributions' => 7 }], 'truncated' => false }
        )
      end

      example 'Read a published report\'s stored answer as a visitor' do
        do_request(query: sql, layout_id: layout.id)

        assert_status 200
        expect(response_data[:attributes][:rows]).to eq [{ contributions: 7 }]
      end

      example 'Read it as a resident', document: false do
        header_token_for create(:user)

        do_request(query: sql, layout_id: layout.id)

        assert_status 200
      end

      example 'Read it as a moderator who does not own it', document: false do
        header_token_for create(:project_moderator, projects: [report.phase.project])

        do_request(query: sql, layout_id: layout.id)

        assert_status 200
      end

      example '[error] Try to read one that is not published', document: false do
        report.update!(visible: false)

        do_request(query: sql, layout_id: layout.id)

        assert_status 401
      end

      example '[error] Try to read one that is not published as a moderator of another project', document: false do
        report.update!(visible: false)
        header_token_for create(:project_moderator, projects: [create(:project)])

        do_request(query: sql, layout_id: layout.id)

        assert_status 401
      end
    end

    context 'when the renderer renders a block' do
      # The browser in the renderer has no session: it holds a token good for
      # one layout's data and nothing else.
      let(:token) do
        ContentBuilder::ScopedReportingToken.mint(layout_id: layout.id, user_id: create(:admin).id)
      end

      example 'Run a query with a scoped token' do
        do_request(query: sql, layout_id: layout.id, reporting_token: token)

        assert_status 200
        expect(response_data[:attributes][:snapshot]).to be true
        expect(layout.query_snapshots.count).to eq 1
      end

      example '[error] Try to read another layout with it', document: false do
        other = create(:layout)

        do_request(query: sql, layout_id: other.id, reporting_token: token)

        assert_status 401
        expect(other.query_snapshots.count).to eq 0
      end
    end

    # A report about a project reads that project's rows, whoever asks, so everyone
    # working on it sees the same answers.
    context 'when the layout belongs to a report about a project' do
      let(:project) { create(:project) }
      let(:report) { create(:report, project: project) }
      let(:layout) { report.layout }
      let(:project_scope) { McpServer::QueryScope.new(project_ids: [project.id]) }

      example 'Run an admin\'s query over the project\'s rows only', document: false do
        admin_header_token

        do_request(query: sql, layout_id: layout.id)

        assert_status 200
        expect(McpServer::ReportingQueryRunner).to have_received(:run).with(anything, scope: project_scope)
      end

      example '[error] Try to read an admin-only view on a project report', document: false do
        admin_header_token

        do_request(query: 'SELECT count(*) FROM reporting_staff_activities', layout_id: layout.id)

        assert_status 422
        expect(json_response_body[:errors][:query].first[:error]).to eq 'rejected'
      end

      example 'Run the renderer\'s query over the project\'s rows only', document: false do
        token = ContentBuilder::ScopedReportingToken.mint(layout_id: layout.id, user_id: create(:admin).id)

        do_request(query: sql, layout_id: layout.id, reporting_token: token)

        assert_status 200
        expect(McpServer::ReportingQueryRunner).to have_received(:run).with(anything, scope: project_scope)
      end

      example 'Run the renderer\'s query for a moderator of other projects over no rows', document: false do
        moderator = create(:project_moderator, projects: [create(:project)])
        token = ContentBuilder::ScopedReportingToken.mint(layout_id: layout.id, user_id: moderator.id)

        do_request(query: sql, layout_id: layout.id, reporting_token: token)

        expect(McpServer::ReportingQueryRunner)
          .to have_received(:run).with(anything, scope: McpServer::QueryScope.new(project_ids: []))
      end

      example 'Run an admin\'s query on a phase report over its project\'s rows only', document: false do
        phase = create(:phase)
        admin_header_token

        do_request(query: sql, layout_id: create(:report, phase: phase).layout.id)

        expect(McpServer::ReportingQueryRunner)
          .to have_received(:run).with(anything, scope: McpServer::QueryScope.new(project_ids: [phase.project_id]))
      end

      example 'Run an admin\'s query on a layout that is no report\'s over every row', document: false do
        admin_header_token

        do_request(query: sql, layout_id: create(:layout).id)

        expect(McpServer::ReportingQueryRunner).to have_received(:run).with(anything, scope: McpServer::QueryScope.all)
      end
    end
  end

  post 'web_api/v1/content_builder_layouts/:layout_id/refresh_snapshots' do
    let(:layout_id) { layout.id }
    let!(:snapshot) do
      create(
        :query_snapshot,
        layout: layout,
        sql: McpServer::SqlSandboxer.validate(sql).normalized_sql,
        data: { 'columns' => ['contributions'], 'rows' => [{ 'contributions' => 0 }], 'truncated' => false },
        executed_at: 1.week.ago
      )
    end

    context 'when admin' do
      before { admin_header_token }

      example_request 'Replace every stored answer the layout holds' do
        assert_status 200
        expect(response_data[:attributes][:refreshed]).to eq 1
        expect(snapshot.reload.executed_at).to be > 1.minute.ago
      end

      # A query that ran once can fail later: the 10s timeout, or a view column that
      # has changed since. The admin is told, rather than shown a 500.
      example '[error] Try to refresh a query that no longer runs', document: false do
        allow(McpServer::ReportingQueryRunner).to receive(:run)
          .and_raise(ActiveRecord::StatementInvalid, 'canceling statement due to statement timeout')

        do_request

        assert_status 422
        expect(json_response_body[:errors][:base].first[:error]).to eq 'execution_failed'
        expect(snapshot.reload.executed_at).to be < 1.minute.ago
      end

      # All of them or none. Half a refresh would leave the report showing two
      # moments at once, which is the thing storing the answers was for.
      example '[error] Try to refresh when the second query is the one that fails', document: false do
        other_sql = 'SELECT count(*) AS other FROM reporting_contributions'
        create(
          :query_snapshot,
          layout: layout,
          sql: McpServer::SqlSandboxer.validate(other_sql).normalized_sql,
          data: { 'columns' => ['other'], 'rows' => [{ 'other' => 0 }], 'truncated' => false },
          executed_at: 1.week.ago
        )
        call = 0
        allow(McpServer::ReportingQueryRunner).to receive(:run) do
          call += 1
          raise ActiveRecord::StatementInvalid, 'canceling statement due to statement timeout' if call > 1

          McpServer::ReportingQueryRunner::Result.new(
            columns: ['contributions'], rows: [{ 'contributions' => 42 }], truncated: false
          )
        end

        do_request

        assert_status 422
        expect(layout.query_snapshots.map { |s| s.reload.executed_at }).to all(be < 1.minute.ago)
      end

      context 'when a chart of a report asks a query that no longer runs' do
        let(:report) { create(:report, phase: create(:phase)) }
        let(:layout) { report.layout }
        let(:broken) do
          create(
            :custom_block_version,
            manifest: attributes_for(:custom_block_version)[:manifest].merge('queries' => [snapshot.sql])
          )
        end
        # As Postgres reports a column that is gone.
        let(:failure) do
          ActiveRecord::StatementInvalid.new('column "week" does not exist').tap do |error|
            allow(error).to receive(:cause).and_return(PG::UndefinedColumn.new('column "week" does not exist'))
          end
        end

        before do
          layout.update_columns(craftjs_json: {
            'ROOT' => { 'type' => 'div', 'isCanvas' => true, 'nodes' => %w[block1] },
            'block1' => {
              'type' => { 'resolvedName' => 'CustomBlock' },
              'props' => { 'blockId' => broken.custom_block_id, 'version' => broken.number },
              'parent' => 'ROOT', 'nodes' => []
            }
          })
          allow(McpServer::ReportingQueryRunner).to receive(:run).and_raise(failure)
        end

        example 'Start a repair of the chart, as the user who refreshed, and say so' do
          expect { do_request }
            .to have_enqueued_job(ReportBuilder::RepairBlockJob)
            .with(report, broken, failure: a_string_including(snapshot.sql, 'column "week" does not exist'), author: an_instance_of(User))
            .exactly(:once)
          assert_status 200
          expect(response_data[:attributes]).to eq(refreshed: 0, executed_at: nil, repairing: true)
          expect(snapshot.reload.executed_at).to be < 1.minute.ago
        end

        # A repair would rewrite a chart that is not broken.
        example '[error] Start no repair when the query failed for a passing reason', document: false do
          allow(failure).to receive(:cause).and_return(PG::QueryCanceled.new('canceling statement due to statement timeout'))

          expect { do_request }.not_to have_enqueued_job(ReportBuilder::RepairBlockJob)
          assert_status 422
        end

        example '[error] Start one repair however often the data is refreshed', document: false do
          expect { 2.times { do_request } }.to have_enqueued_job(ReportBuilder::RepairBlockJob).exactly(:once)
          assert_status 422
        end

        # A stale editor saved the broken pin back after a repair, which dropped its answer.
        example 'Start a repair of a chart that holds no stored answer', document: false do
          snapshot.destroy!

          expect { do_request }.to have_enqueued_job(ReportBuilder::RepairBlockJob).exactly(:once)
          assert_status 200
        end

        example '[error] Start no repair when the database refuses access to the view', document: false do
          allow(failure).to receive(:cause).and_return(PG::InsufficientPrivilege.new('permission denied for view'))

          expect { do_request }.not_to have_enqueued_job(ReportBuilder::RepairBlockJob)
        end

        example '[error] Start no repair when the query is only refused for this user', document: false do
          allow(McpServer::ReportingQueryRunner).to receive(:run)
            .and_raise(McpServer::ReportingQueryRunner::Rejected, 'not available to you')

          expect { do_request }.not_to have_enqueued_job(ReportBuilder::RepairBlockJob)
        end

        example 'Start a repair when the query is refused whoever asks', document: false do
          allow(McpServer::ReportingQueryRunner).to receive(:run)
            .and_raise(McpServer::ReportingQueryRunner::Rejected, 'unknown view')
          allow(McpServer::ReportingQueryRunner).to receive(:validate!)
            .and_raise(McpServer::ReportingQueryRunner::Rejected, 'unknown view')

          expect { do_request }.to have_enqueued_job(ReportBuilder::RepairBlockJob).exactly(:once)
        end

        example '[error] Start no repair when AI reporting is off', document: false do
          SettingsService.new.deactivate_feature!('llm_reporting')

          expect { do_request }.not_to have_enqueued_job(ReportBuilder::RepairBlockJob)
        end
      end
    end

    # LayoutPolicy#update? goes through UserRoleService#can_moderate?, which has no
    # case for reports, so the report's own edit rule is what decides.
    context 'when the report is moderated by the user' do
      let(:report) { create(:report, phase: create(:phase)) }
      let(:layout) { report.layout }

      before { header_token_for create(:project_moderator, projects: [report.phase.project]) }

      example_request 'Replace every stored answer the report holds' do
        assert_status 200
        expect(snapshot.reload.executed_at).to be > 1.minute.ago
        expect(report.edits.sole).to have_attributes(source: 'human', kind: 'data_refresh')
      end

      example 'Refresh a report that holds no stored answers', document: false do
        snapshot.destroy!

        do_request

        assert_status 200
        expect(report.edits).to be_empty
      end
    end

    context 'when an admin refreshes a report about a project' do
      let(:report) { create(:report, project: create(:project)) }
      let(:layout) { report.layout }

      before { admin_header_token }

      example_request 'Re-run every stored answer over the project\'s rows only', document: false do
        assert_status 200
        expect(McpServer::ReportingQueryRunner)
          .to have_received(:run).with(anything, scope: McpServer::QueryScope.new(project_ids: [report.project_id]))
      end
    end

    context 'when a moderator of the project and of another project refreshes a report about the project' do
      let(:project) { create(:project) }
      let(:report) { create(:report, project: project) }
      let(:layout) { report.layout }

      before { header_token_for create(:project_moderator, projects: [project, create(:project)]) }

      example_request 'Re-run every stored answer over the report\'s project only', document: false do
        assert_status 200
        expect(McpServer::ReportingQueryRunner)
          .to have_received(:run).with(anything, scope: McpServer::QueryScope.new(project_ids: [project.id]))
      end
    end

    context 'when visitor' do
      example_request '[error] Try to refresh without authorization' do
        assert_status 401
        expect(snapshot.reload.executed_at).to be < 1.minute.ago
      end
    end
  end
end
