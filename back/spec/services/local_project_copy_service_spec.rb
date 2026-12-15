# frozen_string_literal: true

require 'rails_helper'

describe LocalProjectCopyService do
  let(:service) { described_class.new }

  describe 'project copy' do
    # Some factories use en & nl-NL multilocs, others use en & nl-BE, but the apply_template method, invoked by the
    # LocalProjectCopyService, will only apply multiloc k-v pairs with keys that match the target tenant locale(s).
    # Thus, we specify all 3 locales to enable easier testing with factory generated multilocs.
    before_all do
      config = AppConfiguration.instance
      config.settings['core']['locales'] = %w[en nl-BE nl-NL]
      config.save!
    end

    let(:with_permissions) { false }
    let!(:open_ended_project) do
      create(
        :single_phase_ideation_project,
        phase_attrs: {
          with_permissions: with_permissions,
          participation_method: 'ideation',
          submission_enabled: true,
          commenting_enabled: true,
          reacting_enabled: true,
          reacting_like_method: 'unlimited',
          reacting_like_limited_max: 10,
          reacting_dislike_enabled: true,
          reacting_dislike_method: 'limited',
          reacting_dislike_limited_max: 3,
          presentation_mode: 'card',
          ideas_order: 'trending',
          input_term: 'idea'
        },
        admin_publication_attributes: {
          publication_status: 'published'
        },
        title_multiloc: { en: 'Copy me' },
        slug: 'copy-me',
        description_preview_multiloc: { en: 'Description preview text' },
        comments_count: 0,
        ideas_count: 0,
        include_all_areas: false,
        internal_role: nil,
        visible_to: 'public',
        folder_id: nil
      )
    end

    let!(:timeline_project) { create(:project_with_past_ideation_and_current_information_phase) }
    let!(:folder) { create(:project_folder) }

    it 'creates a new project when copying' do
      project_count = Project.count
      service.copy(open_ended_project)

      expect(Project.count).to eq project_count + 1
    end

    it 'copies basic project attributes' do
      copied_project = service.copy(open_ended_project)

      except_attributes = %i[id title_mutliloc slug preview_token updated_at created_at]
      expect(copied_project.as_json(except: except_attributes))
        .to eq open_ended_project.as_json(except: except_attributes)
    end

    it 'creates a copied project with an associated publication status of draft' do
      copied_project = service.copy(open_ended_project)

      expect(copied_project.admin_publication.publication_status).to eq 'draft'
    end

    it 'adds a suffix to the title_multiloc' do
      open_ended_project.title_multiloc['en'] = 'Test title'
      copied_project = service.copy(open_ended_project)

      expect(copied_project.title_multiloc['en']).to eq 'Test title - Copy'
    end

    it 'ensures uniqueness of slug(s)' do
      copied_project1 = service.copy(open_ended_project)
      expect(copied_project1.slug).to eq "#{open_ended_project.slug}-copy"

      copied_project2 = service.copy(open_ended_project.reload)
      expect(copied_project2.slug).to eq "#{open_ended_project.slug}-copy-1"
    end

    it 'creates a new preview token' do
      copied_project = service.copy(open_ended_project)

      expect(copied_project.preview_token).not_to eq open_ended_project.preview_token
    end

    it 'copies project to same folder as source project' do
      source_project = build(:project, folder_id: folder.id)
      copied_project = service.copy(source_project)

      expect(copied_project.folder_id).to eq source_project.folder_id
    end

    it 'copies only the newest card image when the source project has several' do
      # Written past the callbacks: creating an image removes the project's other images.
      { 'newest' => 1.day.ago, 'oldest' => 2.days.ago }.each do |alt_text, created_at|
        create(:project_image, alt_text_multiloc: { 'en' => alt_text }).update_columns(
          project_id: open_ended_project.id, created_at: created_at
        )
      end
      copied_project = service.copy(open_ended_project.reload)

      expect(copied_project.project_images.map(&:alt_text_multiloc)).to eq [{ 'en' => 'newest' }]
    end

    it 'copies project to same space as source project' do
      source_project = create(:project, space: create(:space))
      copied_project = service.copy(source_project)

      expect(copied_project.space_id).to eq source_project.space_id
    end

    it 'copies project to the space of the given folder' do
      source_project = create(:project, space: create(:space))
      dest_folder = create(:project_folder, space: create(:space))
      copied_project = service.copy(source_project, dest_folder: dest_folder)

      expect(copied_project.folder_id).to eq dest_folder.id
      expect(copied_project.space_id).to eq dest_folder.space_id
    end

    it 'copies project out of its space when given no space' do
      source_project = create(:project, space: create(:space))
      copied_project = service.copy(source_project, dest_space: nil)

      expect(copied_project.space_id).to be_nil
    end

    it 'refuses a space that does not match the given folder' do
      source_project = create(:project)
      dest_folder = create(:project_folder, space: create(:space))

      expect { service.copy(source_project, dest_folder: dest_folder, dest_space: create(:space)) }
        .to raise_error(ArgumentError)
    end

    it 'associates areas of source project with copied project' do
      source_project = build(:project, areas: create_list(:area, 2))
      copied_project = service.copy(source_project)

      expect(copied_project.areas.map(&:as_json)).to match_array(source_project.areas.map(&:as_json))
    end

    it 'associates global topics of source project with copied project' do
      source_project = create(:project, global_topics: create_list(:global_topic, 2))
      copied_project = service.copy(source_project.reload)

      expect(copied_project.global_topics.map(&:as_json)).to match_array(source_project.global_topics.map(&:as_json))
    end

    it 'copies associated input_topics' do
      create_list(:input_topic, 2, project_id: open_ended_project.id)
      copied_project = service.copy(open_ended_project)

      expect(copied_project.input_topics.count).to eq 2
      expect(copied_project.input_topics.map { it.as_json(except: %i[id project_id created_at updated_at]) })
        .to match_array(open_ended_project.input_topics.map { it.as_json(except: %i[id project_id created_at updated_at]) })
    end

    it 'copies nested associated input_topics preserving hierarchy' do
      parent_topic = create(:input_topic, project_id: open_ended_project.id)
      child_topic1 = create(:input_topic, parent: parent_topic, project_id: open_ended_project.id)
      child_topic2 = create(:input_topic, parent: parent_topic, project_id: open_ended_project.id)
      copied_project = service.copy(open_ended_project)
      copied_parent_topic = copied_project.input_topics.find_by(title_multiloc: parent_topic.title_multiloc)
      copied_child_topic1 = copied_project.input_topics.find_by(title_multiloc: child_topic1.title_multiloc)
      copied_child_topic2 = copied_project.input_topics.find_by(title_multiloc: child_topic2
        .title_multiloc)
      expect(copied_child_topic1.parent_id).to eq copied_parent_topic.id
      expect(copied_child_topic2.parent_id).to eq copied_parent_topic.id
    end

    it 'copies associated maps configs and layers' do
      map_config = create(:map_config, mappable: open_ended_project, tile_provider: 'https://groovy_map_tiles')

      create_list(:layer, 2, map_config_id: map_config.id)
      copied_project = service.copy(open_ended_project)

      expect(copied_project.map_config.center).to eq open_ended_project.map_config.center

      expect(copied_project.map_config.layers.map do |record|
        record.as_json(except: %i[id map_config_id updated_at created_at])
      end)
        .to match_array(open_ended_project.map_config.layers.map do |record|
          record.as_json(except: %i[id map_config_id updated_at created_at])
        end)
    end

    it 'copies associated volunteering_causes' do
      volunteering_project = create(:single_phase_volunteering_project)
      create_list(:cause, 2, phase: volunteering_project.phases.first)
      copied_project = service.copy(volunteering_project.reload)

      expect(copied_project.phases.first.causes.map do |record|
        record.as_json(except: %i[id phase_id image updated_at created_at])
      end)
        .to match_array(volunteering_project.phases.first.causes.map do |record|
          record.as_json(except: %i[id phase_id image updated_at created_at])
        end)
    end

    it 'copies associated custom_forms & related custom_fields & custom_field_options' do
      custom_form = create(
        :custom_form,
        participation_context_id: open_ended_project.id,
        participation_context_type: 'Project'
      )
      create_list(:custom_field_select, 5, :with_options, resource_type: 'CustomForm', resource_id: custom_form.id)
      copied_project = service.copy(open_ended_project.reload)

      expect(copied_project.custom_form.custom_fields.map do |record|
        record.as_json(except: %i[id resource_id updated_at created_at])
      end)
        .to match_array(open_ended_project.custom_form.custom_fields.map do |record|
          record.as_json(except: %i[id resource_id updated_at created_at])
        end)

      source_custom_field = open_ended_project.custom_form.custom_fields.last
      copied_custom_field = copied_project.custom_form.custom_fields
        .find_by(key: source_custom_field.key)

      expect(copied_custom_field.options.map do |record|
        record.as_json(except: %i[id custom_field_id updated_at created_at])
      end)
        .to match_array(copied_custom_field.options.map do |record|
          record.as_json(except: %i[id custom_field_id updated_at created_at])
        end)
    end

    it 'copies associated poll questions & options' do
      source_project = create(:single_phase_poll_project)
      create_list(
        :poll_question,
        2,
        :with_options,
        phase: source_project.phases.first
      )
      source_phase = source_project.phases.first

      copied_project = service.copy(source_project)
      copied_phase = copied_project.phases.first

      expect(copied_phase.poll_questions.count).to eq 2
      expect(copied_phase.poll_questions.map do |record|
        record.as_json(except: %i[id phase_id updated_at created_at])
      end)
        .to match_array(source_phase.poll_questions.map do |record|
          record.as_json(except: %i[id phase_id updated_at created_at])
        end)

      source_question = source_phase.poll_questions.last
      copied_question = copied_phase.poll_questions.find_by(title_multiloc: source_question.title_multiloc)

      expect(copied_question.options.map { |record| record.as_json(except: %i[id question_id updated_at created_at]) })
        .to match_array(source_question.options.map do |record|
          record.as_json(except: %i[id question_id updated_at created_at])
        end)
    end

    it "associates correct groups with copied project's groups visibility permission" do
      source_project = create(:private_groups_project)

      copied_project = service.copy(source_project)
      expect(copied_project.groups).to match_array(source_project.groups)
    end

    describe 'when a certain project action is permitted only for certain groups' do
      let(:with_permissions) { true }
      let(:groups) { create_list(:group, 2) }
      let(:permission) do
        open_ended_project.phases.first.permissions
          .find_by(action: 'commenting_idea')
      end

      it 'copies the action groups permission' do
        permission.update!(permitted_by: 'users', groups: groups)

        copied_project = service.copy(open_ended_project)
        expect(copied_project.phases.first.permissions.find_by(action: 'commenting_idea').groups).to match_array(groups)
      end
    end

    describe 'when source project has file attachments' do
      before do
        create_list(:file, 2, projects: [open_ended_project]).each do |file|
          create(:file_attachment, file: file, attachable: open_ended_project)
        end
      end

      it 'creates associated copies of the files and their attachments' do
        copied_project = service.copy(open_ended_project)

        expect(copied_project.files.count).to eq 2
        expect(copied_project.file_attachments.count).to eq 2
        expect(copied_project.attached_files.map(&:name))
          .to match_array(open_ended_project.attached_files.map(&:name))
      end
    end

    it 'copies basic phase attributes' do
      ignore_attributes = %i[
        id project_id start_at end_at updated_at created_at
        voting_method voting_max_total voting_min_total voting_max_votes_per_idea
        survey_embed_url survey_service
      ]
      copied_project = service.copy(timeline_project)

      expect(copied_project.phases.map do |record|
        record.as_json(except: ignore_attributes)
      end)
        .to match_array(timeline_project.phases.map do |record|
          record.as_json(except: ignore_attributes)
        end)
    end

    describe 'when a certain phase action is permitted only for certain groups' do
      let!(:source_project) { create(:project_with_active_ideation_phase) }
      let(:groups) { create_list(:group, 2) }
      let(:permission) do
        Permissions::PermissionsUpdateService.new.update_all_permissions
        phase = TimelineService.new.current_phase_not_archived(source_project)
        override_permissions!(phase, actions: ['commenting_idea']).first
      end

      it 'copies the action groups permission' do
        permission.update!(permitted_by: 'users', groups: groups)

        copied_project = service.copy(source_project)
        expect(copied_project.phases.first.permissions.find_by(action: 'commenting_idea').groups).to match_array(groups)
      end

      it 'leaves the actions that inherit the global permission inherited' do
        permission.update!(permitted_by: 'users', groups: groups)

        copied_project = service.copy(source_project)
        copied_phase = copied_project.phases.first
        expect(copied_phase.permissions.pluck(:action)).to eq ['commenting_idea']
        expect(Permissions::PermissionInheritanceService.new.find(copied_phase, 'posting_idea')).to be_inherited
      end
    end

    describe 'when source project phase has file attachments' do
      let(:source_phase) { timeline_project.phases.order(:start_at).first }

      before do
        files = create_list(:file, 2, projects: [timeline_project])
        files.each { |file| create(:file_attachment, file: file, attachable: source_phase) }
      end

      it 'creates associated copies of the files and their attachments' do
        copied_project = service.copy(timeline_project)
        copied_phase = copied_project.phases.order(:start_at).first

        expect(copied_phase.file_attachments.count).to eq 2
        expect(copied_phase.attached_files.map(&:name))
          .to match_array(source_phase.attached_files.map(&:name))
      end
    end

    it 'shifts timelines of phases to start first phase on day of copying' do
      # Pin the date so that neither the original timeline nor the copied one (which
      # starts today) crosses a DST boundary.
      travel_to Time.zone.parse('2026-06-15 12:00') do
        project = create(:project)
        create(:phase, project: project, start_at: 10.days.ago, end_at: 5.days.ago)
        create(:phase, project: project, participation_method: 'information', start_at: 5.days.ago, end_at: 5.days.from_now)

        phase1_start = project.phases.first.start_at
        phase2_end = project.phases.second.end_at

        copied_project = service.copy(project)
        copied_phase1_start = copied_project.phases.first.start_at
        copied_phase2_end = copied_project.phases.second.end_at

        today = Date.current
        expect(copied_phase1_start)
          # The first phase should start on the copy date at the same time as the original
          # phase. Subsecond precision is lost by the serialization/deserialization
          # process used by LocalProjectCopyService.
          .to be_within(1.second)
          .of(phase1_start.change(year: today.year, month: today.month, day: today.day))

        expect(copied_phase2_end - copied_phase1_start)
          .to be_within(1.second).of(phase2_end - phase1_start)
      end
    end

    describe 'when source project has associated content builder layout' do
      let(:layout) { create(:layout, code: 'project_description') }

      it 'copies content builder layout' do
        copied_project = service.copy(layout.content_buildable)

        expect(copied_project.content_builder_layouts.first
          .as_json(only: %i[content_buildable_type code enabled]))
          .to eq(layout.as_json(only: %i[content_buildable_type code enabled]))
      end

      it 'copies associated layout images as new images, associated with copied layout' do
        original_images = create_list(:layout_image, 2)
        layout.update!(craftjs_json: {
          'ROOT' => {
            'type' => 'div',
            'isCanvas' => true,
            'props' => { 'id' => 'e2e-content-builder-frame' },
            'displayName' => 'div',
            'custom' => {},
            'hidden' => false,
            'nodes' => %w[B8vvp7in1B nt24xY6COf],
            'linkedNodes' => {}
          },
          'B8vvp7in1B' => {
            'type' => { 'resolvedName' => 'HomepageBanner' },
            'isCanvas' => false,
            'props' => {
              'homepageSettings' => { 'banner_layout' => 'full_width_banner_layout' },
              'image' => { 'dataCode' => original_images.first.code }
            },
            'displayName' => 'HomepageBanner',
            'parent' => 'ROOT',
            'hidden' => false,
            'nodes' => [],
            'linkedNodes' => {}
          },
          'nt24xY6COf' => {
            'type' => { 'resolvedName' => 'ImageMultiloc' },
            'isCanvas' => false,
            'props' => {
              'image' => {
                'id' => 'image',
                'alt' => '',
                'dataCode' => original_images.last.code
              }
            },
            'displayName' => 'Image',
            'parent' => 'ROOT',
            'hidden' => false,
            'nodes' => [],
            'linkedNodes' => {}
          }
        })

        copied_project = service.copy(layout.content_buildable)

        new_images = ContentBuilder::LayoutImage.where.not(id: original_images)
        expect(copied_project.content_builder_layouts.first.craftjs_json).to match({
          'ROOT' => {
            'type' => 'div',
            'isCanvas' => true,
            'props' => { 'id' => 'e2e-content-builder-frame' },
            'displayName' => 'div',
            'custom' => {},
            'hidden' => false,
            'nodes' => %w[B8vvp7in1B nt24xY6COf],
            'linkedNodes' => {}
          },
          'B8vvp7in1B' => {
            'type' => { 'resolvedName' => 'HomepageBanner' },
            'isCanvas' => false,
            'props' => {
              'homepageSettings' => { 'banner_layout' => 'full_width_banner_layout' },
              'image' => { 'dataCode' => (eq(new_images.first.code) | eq(new_images.last.code)) }
            },
            'displayName' => 'HomepageBanner',
            'parent' => 'ROOT',
            'hidden' => false,
            'nodes' => [],
            'linkedNodes' => {}
          },
          'nt24xY6COf' => {
            'type' => { 'resolvedName' => 'ImageMultiloc' },
            'isCanvas' => false,
            'props' => {
              'image' => {
                'id' => 'image',
                'alt' => '',
                'dataCode' => (eq(new_images.first.code) | eq(new_images.last.code))
              }
            },
            'displayName' => 'Image',
            'parent' => 'ROOT',
            'hidden' => false,
            'nodes' => [],
            'linkedNodes' => {}
          }
        })
      end

      it 'points file widgets at the copied files' do
        source_project = layout.content_buildable
        files = %w[agenda.pdf minutes.pdf].map { |name| create(:file, name: name, projects: [source_project]) }
        layout.update!(craftjs_json: {
          'ROOT' => { 'type' => { 'resolvedName' => 'Container' }, 'nodes' => %w[file0 file1] },
          'file0' => { 'type' => { 'resolvedName' => 'FileAttachment' }, 'props' => { 'fileId' => files[0].id } },
          'file1' => { 'type' => { 'resolvedName' => 'FileAttachment' }, 'props' => { 'fileId' => files[1].id } }
        })

        copied_layout = service.copy(source_project).content_builder_layouts.first
        copied_file_names = Files::File.where(id: copied_layout.referenced_file_ids).pluck(:id, :name).to_h

        expect(copied_file_names.keys).not_to include(*files.map(&:id))
        expect(copied_file_names[copied_layout.craftjs_json.dig('file0', 'props', 'fileId')]).to eq 'agenda.pdf'
        expect(copied_file_names[copied_layout.craftjs_json.dig('file1', 'props', 'fileId')]).to eq 'minutes.pdf'
        expect(copied_layout.file_attachments.pluck(:file_id)).to match_array(copied_file_names.keys)
      end
    end

    describe 'when source project has non-zero baskets_count or votes_count' do
      let!(:source_project) { create(:project, baskets_count: 42, votes_count: 53) }

      it 'sets baskets_count and votes_count to zero' do
        copied_project = service.copy(source_project)

        expect(copied_project.baskets_count).to eq 0
        expect(copied_project.votes_count).to eq 0
      end
    end

    describe 'when source project has phase with non-zero baskets_count or votes_count' do
      let(:phase) { create(:budgeting_phase, baskets_count: 42, votes_count: 53) }
      let!(:source_project) { create(:project, phases: [phase]) }

      it 'sets baskets_count and votes_count to zero' do
        copied_project = service.copy(source_project)

        expect(copied_project.phases.first.baskets_count).to eq 0
        expect(copied_project.phases.first.votes_count).to eq 0
      end
    end
  end
end
