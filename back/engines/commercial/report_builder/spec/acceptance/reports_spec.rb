# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Reports' do
  explanation 'Customizable reports'

  header 'Content-Type', 'application/json'

  # Shared parameter descriptions
  name_param_desc = 'The name of the report.'
  craftjs_json_param_desc = 'The craftjs layout configuration.'

  get 'web_api/v1/reports' do
    parameter :owner_id, 'Filter reports by owner id(s).', required: false
    parameter :search, 'Search reports by name.', required: false
    parameter :service, 'Filter only the reports from super admins or non-super admins.', required: false

    let_it_be(:reports) { create_list(:report, 3) }

    describe 'when authorized' do
      before { admin_header_token }

      example_request 'List all reports' do
        assert_status 200
        expect(response_ids).to match_array(reports.pluck(:id))

        # Layouts are not included when getting a collection of records.
        expect(json_response_body[:included]).to be_nil
      end

      example 'Search reports by owner' do
        report = reports.first
        owner_id = report.owner_id

        do_request(owner_id: owner_id)
        assert_status 200

        expect(response_ids).to match [report.id]
      end

      example 'Search reports by owners' do
        expected_reports = reports.take(2)
        owner_ids = expected_reports.pluck(:owner_id)

        do_request(owner_id: owner_ids)

        assert_status 200
        expect(response_ids).to match_array(expected_reports.pluck(:id))
      end

      example 'Search by name' do
        report = create(:report, name: 'lemon opera sky')
        query = 'lem sky' # prefix search is enabled

        do_request(search: query)

        assert_status 200
        expect(response_ids).to match [report.id]
      end

      example 'Search by name (no results)' do
        query = 'opera sky'

        do_request(search: query)

        assert_status 200
        expect(response_data).to be_empty
      end

      example 'Get only the reports from super admins (service reports)' do
        super_admin = create(:super_admin)
        service_report = create(:report, owner: super_admin)

        do_request(service: true)

        assert_status 200
        expect(response_ids).to match [service_report.id]
      end

      example 'Get only the reports from non-super admins' do
        super_admin = create(:super_admin)
        _service_report = create(:report, owner: super_admin)

        do_request(service: false)

        assert_status 200
        expect(response_ids).to match_array(reports.pluck(:id))
      end

      example 'Find community monitor reports' do
        community_monitor_phase = create(:community_monitor_survey_phase)
        settings = AppConfiguration.instance.settings
        settings['community_monitor'] = { 'enabled' => true, 'allowed' => true, 'project_id' => community_monitor_phase.project.id }
        AppConfiguration.instance.update!(settings:)

        report = create(:report, community_monitor: true)

        do_request(community_monitor: 'true')
        assert_status 200
        expect(response_ids).to eq [report.id]
      end

      example 'Find community monitor reports (community monitor not configured)' do
        do_request(community_monitor: 'true')
        assert_status 200
        expect(response_data).to be_empty
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'
  end

  get 'web_api/v1/reports/:id' do
    let_it_be(:report) { create(:report) }
    let(:layout) { report.layout }
    let(:id) { report.id }

    describe 'when authorized' do
      before { admin_header_token }

      example_request 'Get one report by id' do
        assert_status 200

        expect(response_data).to match(
          id: report.id,
          type: 'report',
          attributes: {
            action_descriptors: {
              editing_report: {
                enabled: true,
                disabled_reason: nil
              }
            },
            name: report.name,
            created_at: report.created_at.iso8601(3),
            updated_at: report.updated_at.iso8601(3),
            visible: false,
            year: nil,
            quarter: nil
          },
          relationships: {
            layout: { data: { id: layout.id, type: 'content_builder_layout' } },
            owner: { data: { id: report.owner_id, type: 'user' } },
            phase: { data: nil },
            project: { data: nil }
          }
        )

        included = json_response_body[:included]
        expect(included.length).to eq(1)

        included_layout = included.first
        expect(included_layout).to match(
          id: layout.id,
          type: 'content_builder_layout',
          attributes: hash_including(enabled: true, code: 'report', craftjs_json: {})
        )
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'

    describe 'when the report is about a project' do
      let(:project) { create(:project) }
      let(:id) { create(:report, project: project, owner: create(:admin)).id }

      example 'Get an admin\'s project report as a moderator of the project', document: false do
        header_token_for create(:project_moderator, projects: [project])

        do_request

        assert_status 200
        expect(response_data.dig(:attributes, :action_descriptors, :editing_report, :enabled)).to be true
      end

      example '[error] Get it as a moderator of another project', document: false do
        header_token_for create(:project_moderator, projects: [create(:project)])

        do_request

        assert_status 401
      end
    end
  end

  get 'web_api/v1/reports/:id/edits' do
    with_options scope: :page do
      parameter :number, 'Page number'
      parameter :size, 'Number of entries per page'
    end

    let_it_be(:project) { create(:project) }
    let_it_be(:report) { create(:report, project: project) }
    let_it_be(:editor) { create(:admin, first_name: 'Iva', last_name: 'Novak') }
    let(:id) { report.id }

    describe 'when authorized' do
      before { admin_header_token }

      example 'Get the version history of a report' do
        by_hand = travel_to(Time.zone.parse('2026-12-07 14:02')) do
          create(:report_edit, report: report, user: editor)
        end
        travel_to(Time.zone.parse('2026-12-07 14:09')) { by_hand.touch }
        by_ai = travel_to(Time.zone.parse('2026-12-07 16:20')) do
          create(:report_edit, report: report, user: editor, source: 'ai', kind: 'generation')
        end
        create(:report_edit, user: editor)

        travel_to(Time.zone.parse('2026-12-08 10:00')) { do_request }

        assert_status 200
        expect(response_data.pluck(:id)).to eq [by_ai.id, by_hand.id]
        expect(response_data.last).to match(
          id: by_hand.id,
          type: 'report_edit',
          attributes: {
            source: 'human',
            kind: 'content',
            started_at: by_hand.created_at.iso8601(3),
            ended_at: (by_hand.created_at + 7.minutes).iso8601(3),
            user_name: 'Iva Novak'
          },
          relationships: { user: { data: { id: editor.id, type: 'user' } } }
        )
        expect(response_data.first[:attributes]).to include(source: 'ai', kind: 'generation', user_name: 'Iva Novak')
      end

      example 'Get the version history page by page', document: false do
        oldest, middle, newest = [3, 2, 1].map do |days|
          travel_to(days.days.ago) { create(:report_edit, report: report, user: editor) }
        end

        do_request(page: { number: 1, size: 2 })

        assert_status 200
        expect(response_data.pluck(:id)).to eq [newest.id, middle.id]
        expect(json_response_body[:links][:next]).to be_present

        do_request(page: { number: 2, size: 2 })

        expect(response_data.pluck(:id)).to eq [oldest.id]
        expect(json_response_body[:links][:next]).to be_nil
      end

      example 'Get an entry that is years old', document: false do
        travel_to(2.years.ago) { create(:report_edit, report: report, user: editor) }

        do_request

        assert_status 200
        expect(response_data.size).to eq 1
      end

      example 'Get an entry whose user was deleted', document: false do
        create(:report_edit, report: report, user: nil)

        do_request

        assert_status 200
        expect(response_data.sole[:attributes]).to include(user_name: nil)
        expect(response_data.sole.dig(:relationships, :user, :data)).to be_nil
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'

    example 'Get it as a moderator of the project', document: false do
      header_token_for create(:project_moderator, projects: [project])

      do_request

      assert_status 200
    end

    example '[error] Get it as a moderator of another project', document: false do
      header_token_for create(:project_moderator, projects: [create(:project)])

      do_request

      assert_status 401
    end
  end

  post 'web_api/v1/reports/:id/copy' do
    route_description <<~DESC
      Copy a report by ID. The owner of the new report will be the current user.
      
      Note on copying phase reports: Report copies are never associated with a phase,
      even if the source report is a phase report. It follows that:
      - The new report is not published (`visible = false`).
      - Graph data units are not copied over. They only make sense in the context of a
        report that can be published.
    DESC

    let_it_be(:report) { create(:report) }
    let(:id) { report.id }

    describe 'when authorized' do
      let(:current_user) { create(:admin) }

      before { header_token_for current_user }

      example_request 'Copy a report by id' do
        assert_status 201

        clone = ReportBuilder::Report.find(response_data[:id])
        expect(clone.name).to eq("#{report.name} (1)")
        expect(clone.owner_id).to eq(current_user.id)
        expect(clone.phase_id).to be_nil
        expect(clone.visible).to be(false)
        expect(clone.layout.craftjs_json).to eq(report.layout.craftjs_json)
      end

      context 'when the report is about a whole project' do
        let!(:report) { create(:report, project: create(:project)) }

        example 'Copy the report as another report about the project', document: false do
          do_request
          assert_status 201

          copy = ReportBuilder::Report.find(response_data[:id])
          expect(copy.project_id).to eq report.project_id
          expect(copy.scope_project_ids).to eq report.scope_project_ids
          expect(report.project.reports).to eq [report, copy]
        end

        example 'Copy an admin\'s project report as a moderator of the project', document: false do
          moderator = create(:project_moderator, projects: [report.project])
          header_token_for moderator

          do_request
          assert_status 201
          expect(ReportBuilder::Report.find(response_data[:id])).to have_attributes(
            project_id: report.project_id, owner_id: moderator.id
          )
        end
      end

      context 'when the report is a phase report with graph data units' do
        let!(:report) do
          create(:published_graph_data_unit).report.tap do |report|
            report.visible = true
            expect(report.phase_id).not_to be_nil
          end
        end

        example 'Copy the report without the graph data units and phase association', document: false do
          expect { do_request }.not_to change(ReportBuilder::PublishedGraphDataUnit, :count)

          clone = ReportBuilder::Report.find(response_data[:id])
          expect(clone.published_graph_data_units).to be_empty
          expect(clone.phase_id).to be_nil
        end
      end

      context 'when the report contains images' do
        let!(:report) { create(:report, :with_image) }

        # @return [void]
        def clear_data_codes(craftjs_json)
          ContentBuilder::LayoutImageService.new.image_elements(craftjs_json).each do |img_elt|
            img_elt['dataCode'] = nil
          end
        end

        example 'Copy the report and its images', document: false do
          expect { do_request }.to change(ContentBuilder::LayoutImage, :count).by(1)

          craftjs_json_orig = report.layout.craftjs_json
          craftjs_json_copy = ContentBuilder::Layout
            .find_by(content_buildable_id: response_data[:id])
            .craftjs_json

          clear_data_codes(craftjs_json_orig)
          clear_data_codes(craftjs_json_copy)

          expect(craftjs_json_copy).to eq(craftjs_json_orig)
        end
      end

      context 'when the report contains references to itself (its own id)' do
        let!(:report) do
          create(:report) do |report|
            report.layout.update!(craftjs_json: {
              'ROOT' => {
                'type' => 'div',
                'nodes' => ['QoSo5wgDlQ'],
                'props' => { 'id' => 'e2e-content-builder-frame' },
                'custom' => {},
                'hidden' => false,
                'isCanvas' => true,
                'displayName' => 'div',
                'linkedNodes' => {}
              },
              'QoSo5wgDlQ' => {
                'type' => { 'resolvedName' => 'DummyAboutReportWidget' },
                'nodes' => [],
                'props' => { 'reportId' => report.id },
                'custom' => {},
                'hidden' => false,
                'parent' => 'ROOT',
                'isCanvas' => false,
                'displayName' => 'DummyAboutReportWidget',
                'linkedNodes' => {}
              }
            })
          end
        end

        example 'Copy the report and update the references', document: false do
          # sanity check
          expect(report.layout.craftjs_json.to_json).to include(report.id)

          do_request

          clone = ReportBuilder::Report.find(response_data[:id])
          expect(clone.layout.craftjs_json.to_json).not_to include(report.id)
          expect(clone.layout.craftjs_json.to_json).to include(clone.id)
        end
      end

      context 'when called multiple times' do
        example 'Create a report copy with a unique name' do
          do_request

          assert_status 201
          copy1 = ReportBuilder::Report.find(response_data[:id])
          expect(copy1.name).to eq("#{report.name} (1)")

          do_request

          assert_status 201
          copy2 = ReportBuilder::Report.find(response_data[:id])
          expect(copy2.name).to eq("#{report.name} (2)")
        end
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'
  end

  post 'web_api/v1/reports' do
    parameter :name, name_param_desc, scope: :report, required: false
    parameter :year, 'Year of report (Community monitor)', scope: :report, required: false
    parameter :quarter, 'Quarter of report (Community monitor)', scope: :report, required: false
    parameter :craftjs_json, craftjs_json_param_desc, scope: %i[report layout]

    let(:name) { 'my-report' }
    let(:quarter) { '1' }
    let(:year) { '2025' }
    let(:craftjs_json) do
      {
        'nl-BE': {
          ROOT: { type: { resolvedName: 'Container' } }
        }
      }
    end

    describe 'when authorized' do
      let(:user) { create(:admin) }

      before { header_token_for user }

      example 'Create a report' do
        do_request
        assert_status 201

        expect(response_data).to match(
          id: be_a(String),
          type: 'report',
          attributes: {
            action_descriptors: {
              editing_report: {
                enabled: true,
                disabled_reason: nil
              }
            },
            name: name,
            created_at: be_a(String),
            updated_at: be_a(String),
            visible: false,
            year: 2025,
            quarter: 1
          },
          relationships: {
            layout: { data: { id: be_a(String), type: 'content_builder_layout' } },
            owner: { data: { id: be_a(String), type: 'user' } },
            phase: { data: nil },
            project: { data: nil }
          }
        )

        layout_id = response_data.dig(:relationships, :layout, :data, :id)
        expect(json_response_body[:included].pluck(:id)).to include(layout_id)

        report = ReportBuilder::Report.find(response_data[:id])
        expect(report.layout.enabled).to be(true)
        expect(report.layout.code).to eq('report')
        expect(report.owner_id).to eq(user.id)
      end

      context 'when the report belongs to a phase' do
        parameter :phase_id, 'The id of the phase the report belongs to.', required: false, scope: :report

        before { @phase = create(:phase) }

        let(:phase_id) { @phase.id }

        example_request 'Create a phase report' do
          assert_status 201

          report = ReportBuilder::Report.find(response_data[:id])
          expect(report.phase_id).to eq(@phase.id)
        end

        context 'when the phase already has a report' do
          let!(:existing) { create(:report, phase: @phase) }

          example_request 'returns the report the phase already has' do
            assert_status 200

            expect(response_data[:id]).to eq existing.id
            expect(@phase.reload.reports.count).to eq 1
          end
        end
      end

      context 'when the report cannot be saved (e.g., if name is duplicated)' do
        before do
          create(:report, name: name)
        end

        example_request '[error] Does not create the report' do
          assert_status 422
          expect(ReportBuilder::Report.count).to eq(1)
        end
      end

      describe 'side effects', document: false do
        let(:side_fx_service) do
          instance_spy(ReportBuilder::SideFxReportService, 'side_fx_service')
        end

        before do
          allow_any_instance_of(ReportBuilder::WebApi::V1::ReportsController)
            .to receive(:side_fx_service).and_return(side_fx_service)
        end

        example 'runs the before/after_create hooks when the report is successfully created' do
          do_request

          expect(side_fx_service).to have_received(:before_create)
          expect(side_fx_service).to have_received(:after_create)
        end

        example 'only runs the before_create hook when the report creation fails' do
          name = 'Report 1'
          create(:report, name: name)
          do_request(report: { name: name })

          expect(side_fx_service).to have_received(:before_create)
          expect(side_fx_service).not_to have_received(:after_create)
        end
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'
  end

  patch 'web_api/v1/reports/:id' do
    parameter :name, name_param_desc, scope: :report
    parameter :craftjs_json, craftjs_json_param_desc, scope: %i[report layout]

    let_it_be(:report) { create(:report) }
    let(:id) { report.id }

    describe 'when authorized' do
      before { admin_header_token }

      describe 'updating the name of a report' do
        let(:name) { "#{report.name}-new" }

        example_request 'Update the name of a report by id' do
          assert_status 200
          expect(report.reload.name).to eq(name)
          expect(report.edits.sole).to have_attributes(source: 'human', kind: 'details')
        end

        example '[error] Update a report that do not exist' do
          do_request(id: 'do-not-exist')
          assert_status 404
        end

        context 'when the report cannot be saved (e.g., if name is duplicated)' do
          before do
            create(:report, name: name)
          end

          example_request '[error] Does not update the report' do
            assert_status 422
            expect(report).not_to eq(name)
          end
        end
      end

      describe 'updating the layout of a report' do
        let(:craftjs_json) do
          { 'ROOT' => { 'type' => { 'resolvedName' => 'Container' } } }
        end

        example 'Layout successfully updates by report id' do
          do_request
          assert_status 200
          expect(report.reload.layout.craftjs_json).to match(
            craftjs_json
          )
        end
      end

      describe 'updating the visibility of a report' do
        # only phase reports can be visible
        before { report.update!(phase: create(:phase)) }

        example 'Visibility successfully updates by report id' do
          expect(report.reload.visible).to be(false)
          do_request(report: { visible: true })
          assert_status 200
          expect(report.reload.visible).to be(true)
        end
      end

      describe 'side effects', document: false do
        let(:side_fx_service) do
          instance_spy(ReportBuilder::SideFxReportService, 'side_fx_service')
        end

        before do
          allow_any_instance_of(ReportBuilder::WebApi::V1::ReportsController)
            .to receive(:side_fx_service).and_return(side_fx_service)
        end

        example 'runs the before/after_update hooks when the report is successfully updated' do
          do_request(report: { name: 'better-name' })

          expect(side_fx_service).to have_received(:before_update)
          expect(side_fx_service).to have_received(:after_update)
        end

        example 'only runs the before_update hook when the report update fails' do
          name = 'Report 1'
          create(:report, name: name)
          do_request(report: { name: name })

          expect(side_fx_service).to have_received(:before_update)
          expect(side_fx_service).not_to have_received(:after_update)
        end
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'

    describe 'when the report is about a project' do
      let(:project) { create(:project) }
      let(:report) { create(:report, project: project, owner: create(:admin)) }
      let(:id) { report.id }

      example 'Rename an admin\'s project report as a moderator of the project', document: false do
        header_token_for create(:project_moderator, projects: [project])

        do_request(report: { name: 'by-the-moderator' })

        assert_status 200
        expect(report.reload.name).to eq 'by-the-moderator'
      end
    end

    # A report's project is what its reporting queries read, so it is set when the
    # report is created and never moved. Moving one to another project's phase would
    # show answers read from the first project to the second project's moderators.
    describe 'when the update names another phase' do
      let(:phase) { create(:phase) }
      let(:report) { create(:report, phase: phase) }
      let(:id) { report.id }

      example 'Keep a report in its phase', document: false do
        other_phase = create(:phase)
        header_token_for create(:project_moderator, projects: [phase.project, other_phase.project])

        do_request(report: { phase_id: other_phase.id })

        assert_status 200
        expect(report.reload.phase_id).to eq phase.id
      end
    end
  end

  delete 'web_api/v1/reports/:id' do
    let_it_be(:report) { create(:report) }
    let(:id) { report.id }

    describe 'when authorized' do
      before { admin_header_token }

      example_request 'Delete one report by id' do
        assert_status 204
        expect { ReportBuilder::Report.find(id) }.to raise_error(ActiveRecord::RecordNotFound)
      end

      describe 'side effects', document: false do
        let(:side_fx_service) do
          instance_spy(ReportBuilder::SideFxReportService, 'side_fx_service')
        end

        before do
          allow_any_instance_of(ReportBuilder::WebApi::V1::ReportsController)
            .to receive(:side_fx_service).and_return(side_fx_service)
        end

        example 'runs the before/after_destroy hooks when the report is successfully deleted' do
          do_request

          expect(side_fx_service).to have_received(:before_destroy)
          expect(side_fx_service).to have_received(:after_destroy)
        end

        example 'only runs the before_destroy hook when the report deletion fails' do
          allow_any_instance_of(ReportBuilder::Report).to receive(:destroy).and_return(false)

          do_request

          expect(side_fx_service).to have_received(:before_destroy)
          expect(side_fx_service).not_to have_received(:after_destroy)
        end
      end
    end

    example '[error] Delete a report that do not exist' do
      do_request(id: 'do-not-exist')
      assert_status 404
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'
  end

  post 'web_api/v1/reports/:id/generate' do
    route_description <<~DESC
      Compose the whole report with an LLM, in the background. Returns the job tracker
      to poll for progress; the composed layout replaces whatever the report contains.

      Only for reports of a phase: the report is about the project behind that phase.
    DESC

    let_it_be(:phase) { create(:phase) }
    let_it_be(:report) { create(:report, phase: phase) }
    let(:id) { report.id }

    before { SettingsService.new.activate_feature!('llm_reporting') }

    describe 'when authorized' do
      let(:current_user) { create(:admin) }

      before { header_token_for current_user }

      example 'Generate a report', :active_job_que_adapter do
        expect { do_request }
          .to change { QueJob.by_job_class(ReportBuilder::GenerateReportJob).count }.by(1)

        assert_status 202
        expect(response_data).to include(
          type: 'job',
          attributes: hash_including(
            job_type: 'ReportBuilder::GenerateReportJob',
            progress: 0,
            total: 1,
            completed_at: nil
          ),
          relationships: hash_including(
            owner: { data: { id: current_user.id, type: 'user' } },
            project: { data: { id: phase.project_id, type: 'project' } },
            context: { data: { id: report.id, type: 'report' } }
          )
        )
      end

      example '[error] Generate a report while a run is already in progress', :active_job_que_adapter do
        create(
          :jobs_tracker,
          context: report,
          root_job_type: ReportBuilder::GenerateReportJob.name,
          project: phase.project
        )

        expect { do_request }
          .not_to change { QueJob.by_job_class(ReportBuilder::GenerateReportJob).count }

        assert_status 409
        expect(json_response_body.dig(:errors, :base).first[:error]).to eq 'generation_in_progress'
      end

      example '[error] Generate a report while a killed run waits in the queue', :active_job_que_adapter, document: false do
        create(
          :jobs_tracker,
          context: report,
          root_job_type: ReportBuilder::GenerateReportJob.name,
          project: phase.project,
          updated_at: 2.hours.ago
        )

        expect { do_request }
          .not_to change { QueJob.by_job_class(ReportBuilder::GenerateReportJob).count }

        assert_status 409
      end

      example '[error] Generate a report while a chat turn is running', :active_job_que_adapter do
        report.chat!(locale: 'en').update!(status: 'running', turn_started_at: Time.current)

        expect { do_request }
          .not_to change { QueJob.by_job_class(ReportBuilder::GenerateReportJob).count }

        assert_status 409
      end

      example 'Generate the report of a whole project', :active_job_que_adapter do
        project_report = create(:report, project: create(:project))

        do_request(id: project_report.id)

        assert_status 202
        expect(response_data[:relationships]).to include(
          context: { data: { id: project_report.id, type: 'report' } },
          project: { data: { id: project_report.project_id, type: 'project' } }
        )
      end

      example 'Generate a report while another report of the project is being generated', :active_job_que_adapter, document: false do
        project = create(:project)
        running, other = create_list(:report, 2, project: project)
        create(:jobs_tracker, context: running, root_job_type: ReportBuilder::GenerateReportJob.name, project: project)

        expect { do_request(id: other.id) }
          .to change { QueJob.by_job_class(ReportBuilder::GenerateReportJob).count }.by(1)

        assert_status 202
      end

      example '[error] Generate a report about neither a phase nor a project' do
        do_request(id: create(:report).id)
        assert_status 401
      end

      example '[error] Generate a report with the feature deactivated', document: false do
        SettingsService.new.deactivate_feature!('llm_reporting')

        do_request
        assert_status 401
      end
    end

    # A run reads the reported project's rows only, so its moderators may start one.
    describe 'when the user moderates a project' do
      example 'Generate a report as a moderator of its project', :active_job_que_adapter, document: false do
        moderator = create(:project_moderator, projects: [phase.project])
        header_token_for moderator

        expect { do_request }
          .to change { QueJob.by_job_class(ReportBuilder::GenerateReportJob).count }.by(1)

        assert_status 202
        expect(response_data.dig(:relationships, :owner, :data, :id)).to eq moderator.id
      end

      example '[error] Generate a report as a moderator of another project', document: false do
        header_token_for create(:project_moderator, projects: [create(:project)])

        do_request
        assert_status 401
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'
  end

  post 'web_api/v1/reports/:id/cancel_generation' do
    route_description <<~DESC
      Ask the run in progress — a generation or a chat turn — to stop. The loop reads
      the flag between rounds, so the round under way finishes first; what was written
      up to then is saved.
    DESC

    let_it_be(:phase) { create(:phase) }
    let_it_be(:report, reload: true) { create(:report, phase: phase) }
    let(:id) { report.id }

    before { SettingsService.new.activate_feature!('llm_reporting') }

    describe 'when authorized' do
      let(:current_user) { create(:admin) }

      before { header_token_for current_user }

      example 'Stop the run in progress' do
        run = create(:report_run, report: report, stopped_because: nil)

        do_request

        assert_status 202
        expect(response_data).to include(id: run.id, type: 'generation_cancel')
        expect(run.reload.cancel_requested_at).to be_present
      end

      example 'Asking twice changes nothing', document: false do
        run = create(:report_run, report: report, stopped_because: nil, cancel_requested_at: 1.minute.ago)

        expect { do_request }.not_to change { run.reload.cancel_requested_at }
        assert_status 202
      end

      example '[error] Nothing is running, once a lost run is given up on', document: false do
        create(:report_run, report: report, stopped_because: nil, updated_at: 2.hours.ago)

        do_request

        assert_status 404
      end

      example 'Stop a run whose killed job waits in the queue', document: false do
        run = create(:report_run, report: report, stopped_because: nil, updated_at: 2.hours.ago)
        create(:jobs_tracker, context: report, root_job_type: ReportBuilder::GenerateReportJob.name)

        do_request

        assert_status 202
        expect(run.reload.cancel_requested_at).to be_present
      end

      example '[error] Nothing is running' do
        create(:report_run, report: report, stopped_because: 'done')

        do_request

        assert_status 404
        expect(json_response_body.dig(:errors, :base).first[:error]).to eq 'not_running'
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'
  end

  get 'web_api/v1/reports/:id/chat' do
    route_description 'The conversation in which an admin asks for changes to the report.'

    let_it_be(:report, reload: true) { create(:report, phase: create(:phase)) }
    let(:id) { report.id }

    before { SettingsService.new.activate_feature!('llm_reporting') }

    describe 'when authorized' do
      before { admin_header_token }

      example_request 'Read the report chat before anything was said' do
        assert_status 200
        expect(response_data[:attributes]).to include(turns: [], pending: false)
      end

      example 'Read the report chat' do
        run = create(:report_run, report: report, kind: 'revision', applied_at: Time.current)
        report.chat!(locale: 'en').messages.create!(role: 'user', content: 'shorter please', replayed: false)
        run.append_message!(role: 'user', content: 'shorter please. The report reads:', displayed: false)
        run.append_message!(role: 'assistant', content: 'Done.', replayed: false)

        do_request
        assert_status 200
        expect(response_data[:attributes][:turns].map { |turn| turn.slice(:role, :text) }).to eq [
          { role: 'user', text: 'shorter please' },
          { role: 'assistant', text: 'Done.' }
        ]
        expect(response_data[:attributes][:turns].last[:changed_layout]).to be true
        expect(response_data[:attributes][:pending]).to be false
      end

      example 'An answer from a run that saved nothing did not change the layout', document: false do
        run = create(:report_run, report: report, kind: 'revision')
        run.append_message!(role: 'assistant', content: 'It shows weekly participants.', replayed: false)

        do_request
        expect(response_data[:attributes][:turns].last[:changed_layout]).to be false
      end

      example 'A turn the model still owes an answer to is pending', document: false do
        chat = report.chat!(locale: 'en')
        chat.messages.create!(role: 'user', content: 'shorter please', replayed: false)
        chat.update!(status: 'running', turn_started_at: Time.current)

        do_request
        expect(response_data[:attributes][:pending]).to be true
      end

      example 'A turn whose job never came back is answered as failed', document: false do
        chat = report.chat!(locale: 'en')
        chat.messages.create!(role: 'user', content: 'shorter please', replayed: false)
        chat.update!(status: 'running', turn_started_at: 2.hours.ago)

        do_request
        expect(response_data[:attributes][:pending]).to be false
        expect(response_data[:attributes][:turns].last).to include(
          role: 'assistant', text: ReportBuilder::Report::FAILED_TURN_REPLY
        )
      end
    end

    describe 'when the user moderates a project' do
      before do
        run = create(:report_run, report: report, kind: 'revision')
        run.append_message!(role: 'user', content: 'shorter please', author: create(:admin))
      end

      example 'Read what an admin asked as a moderator of the reported project', document: false do
        header_token_for create(:project_moderator, projects: [report.phase.project])

        do_request
        assert_status 200
        expect(response_data[:attributes][:turns].pluck(:text)).to eq ['shorter please']
      end

      example '[error] Read the report chat as a moderator of another project', document: false do
        header_token_for create(:project_moderator, projects: [create(:project)])

        do_request
        assert_status 401
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'
  end

  post 'web_api/v1/reports/:id/chat' do
    route_description <<~DESC
      Ask for a change to the report. The turn runs in the background; poll the chat
      to see the answer and the report it wrote.
    DESC

    parameter :message, 'What to change about the report.', required: true
    parameter :craftjs_json, 'The layout as it stands in the editor, unsaved edits included.', required: false

    let_it_be(:report, reload: true) { create(:report, phase: create(:phase)) }
    let(:id) { report.id }
    let(:message) { 'Make the summary shorter.' }

    before { SettingsService.new.activate_feature!('llm_reporting') }

    describe 'when authorized' do
      let(:current_user) { create(:admin) }

      before { header_token_for current_user }

      example 'Ask for a change', :active_job_que_adapter do
        expect { do_request }
          .to change { QueJob.by_job_class(ReportBuilder::ReviseReportJob).count }.by(1)

        assert_status 201
        expect(response_data[:attributes][:turns].last).to include(role: 'user', text: message)
        expect(response_data[:attributes][:pending]).to be true
        # The model gets the admin's words inside a prompt the run writes itself.
        # A report's chat is shared, so who asked is only recorded on the message.
        expect(report.chat.messages.sole).to have_attributes(
          content: message, displayed: true, replayed: false, author_id: current_user.id
        )
      end

      # Two runs would write the same layout at once, and both are paid model calls.
      example '[error] Ask for a change while the report is being generated', :active_job_que_adapter do
        create(
          :jobs_tracker,
          context: report,
          root_job_type: ReportBuilder::GenerateReportJob.name,
          project: report.phase.project
        )

        expect { do_request }
          .not_to change { QueJob.by_job_class(ReportBuilder::ReviseReportJob).count }

        assert_status 409
        expect(report.chat.messages).to be_empty
      end

      example 'The unsaved editor layout is what gets revised', :active_job_que_adapter, document: false do
        editor_layout = {
          'ROOT' => { 'type' => 'div', 'nodes' => [], 'props' => { 'id' => 'only-in-the-editor' } }
        }

        do_request(craftjs_json: editor_layout)
        assert_status 201

        enqueued = QueJob.by_job_class(ReportBuilder::ReviseReportJob).last
        expect(enqueued.args.to_json).to include 'only-in-the-editor'
      end

      # Otherwise an admin reading the platform in another language gets a chart
      # written in theirs, in the middle of a report written in one language.
      example 'The turn is written in the report\'s language, not the reader\'s', :active_job_que_adapter,
        document: false do
        report.chat!(locale: 'en')
        current_user.update!(locale: 'nl-NL')

        do_request
        assert_status 201

        enqueued = QueJob.by_job_class(ReportBuilder::ReviseReportJob).last
        expect(enqueued.args.to_json).to include '"locale":"en"'
      end

      example '[error] Ask while a turn is running', :active_job_que_adapter do
        report.chat!(locale: 'en').update!(status: 'running', turn_started_at: Time.current)

        expect { do_request }
          .not_to change { QueJob.by_job_class(ReportBuilder::ReviseReportJob).count }

        assert_status 409
        expect(json_response_body.dig(:errors, :base).first[:error]).to eq 'conversation_busy'
        expect(report.chat.messages).to be_empty
      end

      example 'Ask again after a turn failed', :active_job_que_adapter, document: false do
        report.chat!(locale: 'en').update!(status: 'failed', last_error_code: 'turn_failed')

        do_request
        assert_status 201
        expect(report.chat.reload).to have_attributes(status: 'running', last_error_code: nil)
      end

      example '[error] Ask for nothing', :active_job_que_adapter do
        expect { do_request(message: '  ') }
          .not_to change { QueJob.by_job_class(ReportBuilder::ReviseReportJob).count }

        assert_status 422
        expect(json_response_body.dig(:errors, :message).first[:error]).to eq 'blank'
      end

      example '[error] Ask for too much at once', :active_job_que_adapter, document: false do
        expect { do_request(message: 'a' * (AIAssistant::Message::MAX_CONTENT_LENGTH + 1)) }
          .not_to change { QueJob.by_job_class(ReportBuilder::ReviseReportJob).count }

        assert_status 422
        expect(json_response_body.dig(:errors, :message).first[:error]).to eq 'too_long'
      end

      example '[error] Ask for a change with the feature deactivated', document: false do
        SettingsService.new.deactivate_feature!('llm_reporting')

        do_request
        assert_status 401
      end
    end

    # The chat belongs to the report, not to whoever started it.
    describe 'when the user moderates a project' do
      example 'Carry on an admin\'s conversation as a moderator of the reported project', :active_job_que_adapter, document: false do
        report.chat!(locale: 'en').messages.create!(role: 'user', content: 'shorter please', author: create(:admin))
        moderator = create(:project_moderator, projects: [report.phase.project])
        header_token_for moderator

        expect { do_request }
          .to change { QueJob.by_job_class(ReportBuilder::ReviseReportJob).count }.by(1)

        assert_status 201
        expect(response_data[:attributes][:turns].pluck(:text)).to eq ['shorter please', message]
        expect(report.chat.messages.order(:position).last.author_id).to eq moderator.id
      end

      example '[error] Ask for a change as a moderator of another project', document: false do
        header_token_for create(:project_moderator, projects: [create(:project)])

        expect { do_request }.not_to change(AIAssistant::Message, :count)
        assert_status 401
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'
  end
end
