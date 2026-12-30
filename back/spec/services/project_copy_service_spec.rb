# frozen_string_literal: true

require 'rails_helper'

describe ProjectCopyService do
  let(:service) { described_class.new }

  describe 'project copy' do
    before do
      stub_translations
    end

    it 'exports and imports projects with various configurations' do
      load Rails.root.join('db/seeds.rb')
      Apartment::Tenant.switch('localhost') do
        load Rails.root.join('db/seeds.rb')
      end
      create(:idea_status, code: 'proposed')
      expected_count = 0
      slugs = [nil, 'Your coolest tricks to cool down the city']
      [false, true].each do |include_ideas|
        slugs.each do |new_slug|
          template = Apartment::Tenant.switch('localhost') do
            # A project with an internal role is not copied to another platform.
            project = Project.where(internal_role: nil).sample
            # A fresh service per export: refs are only meaningful within one template,
            # and a reused instance can resolve a ref against a record of the previous
            # export (e.g. a basket whose user is not exported this time), producing a
            # template whose ref points to a record it does not contain.
            described_class.new.export project, include_ideas: include_ideas, new_slug: new_slug
          end

          service.import template
          expected_count += 1
          expect(Project.count).to eq expected_count
        end
      end
    end

    describe 'new_slug' do
      let(:new_slug) { 'custom-project-slug' }

      it 'preserves the slug if possible' do
        template = create(:tenant).switch do
          service.export create(:project), new_slug:
        end
        service.import template
        expect(Project.find_by(slug: 'custom-project-slug')).to be_present
      end

      it 'generates a unique variation of the slug if a project with the slug already exists' do
        template = create(:tenant).switch do
          service.export create(:project), new_slug:
        end
        create(:project, slug: 'custom-project-slug')
        service.import template
        expect(Project.find_by(slug: 'custom-project-slug')).to be_present
      end
    end

    it 'points file widgets at the copied files after a YAML round trip' do
      template_yaml = create(:tenant).switch do
        project = create(:project)
        file = create(:file, name: 'agenda.pdf', projects: [project])
        create(:layout, content_buildable: project, code: 'project_page', craftjs_json: {
          'ROOT' => { 'type' => { 'resolvedName' => 'Container' }, 'nodes' => ['file1'] },
          'file1' => { 'type' => { 'resolvedName' => 'FileAttachment' }, 'props' => { 'fileId' => file.id } }
        })
        service.export(project).to_yaml
      end

      project = service.import(MultiTenancy::Templates::Utils.parse_yml(template_yaml))

      expect(project.content_builder_layouts.sole.referenced_file_ids).to eq [project.files.sole.id]
    end

    it 'exports plain data only when users are anonymized' do
      idea = create(:idea)
      template = service.export(idea.project, include_ideas: true, anonymize_users: true)

      user = MultiTenancy::Templates::Utils.parse_yml(template.to_yaml).dig('models', 'user', 0)
      expect(user['created_at']).to eq(idea.author.registration_completed_at.iso8601)
      expect(user['registration_completed_at']).to eq(user['created_at'])
    end

    it 'exports plain data only for a blocked user' do
      author = create(:user, block_start_at: 1.day.ago, block_end_at: 89.days.from_now, block_reason: 'spam')
      idea = create(:idea, author: author)
      template = service.export(idea.project, include_ideas: true, anonymize_users: false)

      user = MultiTenancy::Templates::Utils.parse_yml(template.to_yaml).dig('models', 'user', 0)
      expect(user['block_start_at']).to eq(author.block_start_at.iso8601)
      expect(user['block_end_at']).to eq(author.block_end_at.iso8601)
    end

    it 'reports the copy and keeps the source file IDs when the file counts differ' do
      source_file_id = nil
      template = create(:tenant).switch do
        project = create(:project)
        source_file_id = create(:file, name: 'agenda.pdf', projects: [project]).id
        create(:layout, content_buildable: project, code: 'project_page', craftjs_json: {
          'ROOT' => { 'type' => { 'resolvedName' => 'Container' }, 'nodes' => ['file1'] },
          'file1' => { 'type' => { 'resolvedName' => 'FileAttachment' }, 'props' => { 'fileId' => source_file_id } }
        })
        service.export(project)
      end
      template['source_file_ids'] << SecureRandom.uuid
      expect(ErrorReporter).to receive(:report_msg)
        .with(a_string_including('file counts differ'), extra: { source_file_count: 2, copied_file_count: 1 })

      project = service.import(template)

      expect(project.content_builder_layouts.sole.referenced_file_ids).to eq [source_file_id]
    end

    it 'successfully copies over native surveys and responses' do
      create(:idea_status_proposed)

      open_ended_project = create(:single_phase_native_survey_project, title_multiloc: { en: 'open ended' })
      form1 = create(:custom_form, participation_context: open_ended_project.phases.first)
      field1 = create(:custom_field_linear_scale, :for_custom_form, resource: form1)
      create(:idea, project: open_ended_project, custom_field_answers: [build(:custom_field_answer, key: field1.key, value: 1, custom_field: field1)], phases: open_ended_project.phases, creation_phase: open_ended_project.phases.first)

      two_phase_project = create(:project_with_future_native_survey_phase, title_multiloc: { en: 'two phase' })
      survey_phase = two_phase_project.phases.last
      ideation_phase = create(:phase, participation_method: 'ideation', project: two_phase_project)
      two_phase_project.phases << ideation_phase
      form2 = create(:custom_form, participation_context: survey_phase)
      field2 = create(:custom_field, :for_custom_form, resource: form2)
      create(:idea, project: two_phase_project, phases: [ideation_phase])
      create(:idea, project: two_phase_project, phases: [survey_phase], creation_phase: survey_phase, custom_field_answers: [build(:custom_field_answer, key: field2.key, value: 'My value', custom_field: field2)])

      template1 = service.export open_ended_project, include_ideas: true
      template2 = service.export two_phase_project, include_ideas: true

      tenant = create(:tenant)
      tenant.switch do
        configure_platform_locales ['en']
        create(:idea_status_proposed)
        expect(Project.count).to eq 0

        service.import template1
        service.import template2

        expect(Project.count).to eq 2
        expect(Phase.count).to eq 3
        expect(Idea.count).to eq 3

        new_open_ended_project = Project.find_by(title_multiloc: { en: 'open ended' })
        expect(new_open_ended_project.phases.first.custom_form.custom_fields.pluck(:input_type)).to eq ['linear_scale']
        new_field1 = new_open_ended_project.phases.first.custom_form.custom_fields.first
        expect(new_open_ended_project.ideas_count).to eq 1
        expect(new_open_ended_project.ideas.first.answer_for_key(new_field1.key)&.value).to eq 1

        new_two_phase_project = Project.find_by(title_multiloc: { en: 'two phase' })
        new_survey_phase = new_two_phase_project.phases.order(:start_at).last
        expect(new_two_phase_project.ideas.map(&:creation_phase_id)).to contain_exactly(nil, new_survey_phase.id)
        expect(new_survey_phase.custom_form.custom_fields.pluck(:input_type)).to eq ['text']
        new_field2 = new_survey_phase.custom_form.custom_fields.first
        expect(new_survey_phase.ideas_count).to eq 1
        expect(new_survey_phase.ideas.first.answer_for_key(new_field2.key)&.value).to eq 'My value'
      end
    end

    it 'copies the survey logic' do
      project = create(:single_phase_native_survey_project, title_multiloc: { en: 'with logic' })
      form = create(:custom_form, participation_context: project.phases.first)
      page1 = create(:custom_field_page, resource: form)
      select_field = create(:custom_field_select, :with_options, resource: form)
      page2 = create(:custom_field_page, resource: form)
      create(:custom_field_form_end_page, resource: form)
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [select_field.options.first.id], goto: 'end')], 'next' => page2.id })
      store_field_logic(page2, { 'display' => { 'all' => [{ 'field' => select_field.id, 'op' => 'present' }] } })

      template = service.export project, local_copy: true
      copied_project = service.import(template, local_copy: true)

      copied_form = copied_project.phases.first.custom_form
      copied_page1, copied_select, copied_page2 = copied_form.custom_fields.to_a
      expect(copied_page1.logic).to eq({ 'jumps' => [jump(copied_select, :one_of, [copied_select.options.first.id], goto: 'end')], 'next' => copied_page2.id })
      expect(copied_page2.logic).to eq({ 'display' => { 'all' => [{ 'field' => copied_select.id, 'op' => 'present' }] } })
      expect(FormLogicJump.where(form_id: copied_form.id).count).to eq(1)
      expect(FormLogicNextPage.where(form_id: copied_form.id).count).to eq(1)
      expect(FormLogicFieldRule.where(form_id: copied_form.id).count).to eq(1)
    end

    it 'copies survey logic on matrix statements' do
      project = create(:single_phase_native_survey_project)
      form = create(:custom_form, participation_context: project.phases.first)
      page1 = create(:custom_field_page, resource: form)
      matrix = create(:custom_field_matrix_linear_scale, resource: form)
      create(:custom_field_page, resource: form)
      create(:custom_field_form_end_page, resource: form)
      store_field_logic(page1, { 'jumps' => [statement_jump(matrix.matrix_statements.last, :one_of, [2], goto: 'end')] })

      copied_project = service.import(service.export(project, local_copy: true), local_copy: true)

      copied_page1, copied_matrix = copied_project.phases.first.custom_form.custom_fields.to_a
      copied_statement = copied_matrix.matrix_statements.find_by!(key: matrix.matrix_statements.last.key)
      expect(copied_statement.id).not_to eq matrix.matrix_statements.last.id
      expect(copied_page1.logic).to eq({ 'jumps' => [statement_jump(copied_statement, :one_of, [2], goto: 'end')] })
    end

    it 'successfully exports custom field text images' do
      description_multiloc = { 'en' => '<img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />' }
      field = create(:custom_field, :for_custom_form, description_multiloc: description_multiloc)

      template = service.export field.resource.participation_context

      expect(template['models']['custom_field'].size).to eq 1
      expect(template['models']['custom_field'].first).to match hash_including(
        'key' => field.key,
        'input_type' => field.input_type,
        'title_multiloc' => field.title_multiloc,
        'description_multiloc' => field.description_multiloc,
        'random_option_ordering' => field.random_option_ordering,
        'dropdown_layout' => field.dropdown_layout,
        'text_images_attributes' => [
          hash_including(
            'imageable_field' => 'description_multiloc',
            'remote_image_url' => match(%r{/uploads/#{uuid_regex}/text_image/image/#{uuid_regex}/#{uuid_regex}.gif})
          )
        ]
      )
    end

    it 'exports project text images, so bridge widget images survive the copy' do
      project = create(:project)
      text_image = create(:text_image, imageable: project, imageable_field: 'craftjs_json')

      template = service.export project

      expect(template['models']['project'].first['text_images_attributes']).to match [
        hash_including(
          'imageable_field' => 'craftjs_json',
          'text_reference' => text_image.text_reference
        )
      ]
    end

    it 'successfully exports custom field option images' do
      field = create(:custom_field_select, :for_custom_form)
      option = create(:custom_field_option, custom_field: field, image: create(:custom_field_option_image))
      template = service.export field.resource.participation_context

      expect(template['models']['custom_field_option_image'].size).to eq 1
      expect(template['models']['custom_field_option_image'].first).to match hash_including(
        'created_at' => an_instance_of(String),
        'updated_at' => an_instance_of(String),
        'custom_field_option_ref' => hash_including('custom_field_ref' => an_instance_of(Hash)),
        'remote_image_url' => an_instance_of(String),
        'ordering' => option.image.ordering
      )
    end

    describe 'project images whose file cannot be resolved' do
      let(:project) { create(:project) }
      let!(:project_image) { create(:project_image, project: project) }

      it 'exports a surviving version when the original file is gone' do
        File.delete(project_image.image.path)

        template = service.export project

        expect(template['models']['project_image'].size).to eq 1
        expect(template['models']['project_image'].first['remote_image_url']).to end_with(
          File.basename(project_image.image.large.path)
        )
      end

      it 'does not export the image when no file is left' do
        File.delete(project_image.image.path)
        File.delete(project_image.image.large.path)

        template = service.export project

        expect(template['models']['project_image']).to be_empty
      end

      it 'exports the image and reports the error when the storage cannot be reached' do
        allow_any_instance_of(CarrierWave::SanitizedFile)
          .to receive(:exists?).and_raise(Errno::ECONNRESET)
        expect(ErrorReporter).to receive(:report).at_least(:once)

        template = service.export project

        expect(template['models']['project_image'].size).to eq 1
        expect(template['models']['project_image'].first['remote_image_url']).to end_with(
          File.basename(project_image.image.path)
        )
      end

      it 'exports the source URL when the image is still a pending temp remote URL' do
        project_image.update_column(:image, 'https://cdn.example.com/an-image.jpg')

        template = service.export project

        expect(template['models']['project_image'].size).to eq 1
        expect(template['models']['project_image'].first['remote_image_url'])
          .to eq 'https://cdn.example.com/an-image.jpg'
      end
    end

    it 'successfully exports matrix custom fields' do
      field = create(:custom_field_matrix_linear_scale, :for_custom_form)
      template = service.export field.resource.participation_context

      expect(template.dig('models', 'custom_field', 0, 'input_type')).to eq 'matrix_linear_scale'
      expect(template['models']['custom_field_matrix_statement'].size).to eq 2
      expect(template['models']['custom_field_matrix_statement']).to contain_exactly(hash_including(
        'title_multiloc' => { 'en' => 'We should send more animals into space' },
        'key' => 'send_more_animals_to_space',
        'ordering' => 0
      ), hash_including(
        'title_multiloc' => { 'en' => 'We should ride our bicycles more often' },
        'key' => 'ride_bicycles_more_often',
        'ordering' => 1
      ))
    end

    it 'skips custom field values with ID references' do
      create(:idea_status_proposed)
      project = create(:single_phase_native_survey_project)
      custom_form = create(:custom_form, participation_context: project)
      supported_fields = %i[custom_field_number custom_field_linear_scale custom_field_checkbox].map do |factory|
        create(factory, :for_custom_form, resource: custom_form)
      end
      unsupported_field1 = create(:custom_field, :for_custom_form, input_type: 'file_upload', resource: custom_form)
      unsupported_field2 = create(:custom_field, :for_custom_form, input_type: 'shapefile_upload', resource: custom_form)
      response = create(:native_survey_response, project: project)
      create(:custom_field_answer, answerable: response, key: supported_fields[0].key, value: 7, custom_field: supported_fields[0])
      create(:custom_field_answer, answerable: response, key: supported_fields[1].key, value: 1, custom_field: supported_fields[1])
      create(:custom_field_answer, answerable: response, key: unsupported_field1.key, value: create(:file_upload, idea: response).id, custom_field: unsupported_field1)
      create(:custom_field_answer, answerable: response, key: unsupported_field2.key, value: create(:file_upload, idea: response).id, custom_field: unsupported_field2)
      create(:custom_field_answer, answerable: response, key: supported_fields[2].key, value: false, custom_field: supported_fields[2])

      template = service.export project.reload, include_ideas: true

      expect(template['models']['idea'].size).to eq 1
      expect(template['models']['custom_field_answer'].pluck('key', 'value')).to contain_exactly(
        [supported_fields[0].key, 7],
        [supported_fields[1].key, 1],
        [supported_fields[2].key, false]
      )
    end

    it 'successfully copies map_configs associated with phase-level form custom_fields, and their layers' do
      open_ended_project = create(:single_phase_native_survey_project, title_multiloc: { en: 'open ended' })
      form1 = create(:custom_form, participation_context: open_ended_project.phases.first)
      page_field = create(:custom_field_page, :for_custom_form, resource: form1)
      map_config1 = create(:map_config, zoom_level: 15, mappable: page_field)
      layer1 = create(:geojson_layer, map_config: map_config1, title_multiloc: { en: 'Layer 1' })
      multipoint_field = create(:custom_field_multipoint, :for_custom_form, resource: form1)
      map_config2 = create(:map_config, zoom_level: 17, mappable: multipoint_field)
      layer2 = create(:geojson_layer, map_config: map_config2, title_multiloc: { en: 'Layer 2' })
      layer3 = create(:esri_feature_layer, map_config: map_config2, title_multiloc: { en: 'Layer 3' })

      template = service.export open_ended_project

      expect(template['models']['custom_field'].size).to eq 2
      expect(template['models']['custom_maps/map_config'].size).to eq 2
      expect(template['models']['custom_maps/layer'].size).to eq 3

      tenant = create(:tenant)
      tenant.switch do
        configure_platform_locales ['en']
        expect(CustomMaps::MapConfig.count).to eq 0
        expect(CustomMaps::Layer.count).to eq 0

        service.import template

        expect(CustomMaps::MapConfig.count).to eq 2
        expect(CustomMaps::MapConfig.all.pluck(:zoom_level))
          .to contain_exactly(map_config1.zoom_level, map_config2.zoom_level)

        expect(CustomMaps::Layer.count).to eq 3
        expect(CustomMaps::Layer.all.pluck(:title_multiloc))
          .to contain_exactly(layer1.title_multiloc, layer2.title_multiloc, layer3.title_multiloc)
      end
    end

    it 'successfully copies map_configs associated with project-level form custom_fields, and their layers' do
      project = create(:project)
      form1 = create(:custom_form, participation_context: project)
      field1 = create(:custom_field_multipoint, :for_custom_form, resource: form1)
      map_config = create(:map_config, zoom_level: 17, mappable: field1)
      layer1 = create(:geojson_layer, map_config: map_config, title_multiloc: { en: 'Layer 1' })
      layer2 = create(:geojson_layer, map_config: map_config, title_multiloc: { en: 'Layer 2' })

      template = service.export project

      expect(template['models']['custom_maps/map_config'].size).to eq 1
      expect(template['models']['custom_maps/layer'].size).to eq 2

      tenant = create(:tenant)
      tenant.switch do
        configure_platform_locales ['en']
        expect(CustomMaps::MapConfig.count).to eq 0
        expect(CustomMaps::Layer.count).to eq 0

        service.import template

        expect(CustomMaps::MapConfig.count).to eq 1
        expect(CustomMaps::MapConfig.first.zoom_level).to eq map_config.zoom_level

        expect(CustomMaps::Layer.count).to eq 2
        expect(CustomMaps::Layer.all.pluck(:title_multiloc))
          .to contain_exactly(layer1.title_multiloc, layer2.title_multiloc)
      end
    end

    it 'successfully copies map_configs associated with projects, and their layers' do
      project = create(:project)
      map_config = create(:map_config, zoom_level: 17, mappable: project)
      layer = create(:geojson_layer, map_config: map_config, title_multiloc: { en: 'Layer title' })

      template = service.export project

      expect(template['models']['custom_maps/map_config'].size).to eq 1
      expect(template['models']['custom_maps/layer'].size).to eq 1

      tenant = create(:tenant)
      tenant.switch do
        configure_platform_locales ['en']
        expect(CustomMaps::MapConfig.count).to eq 0
        expect(CustomMaps::Layer.count).to eq 0

        service.import template

        expect(CustomMaps::MapConfig.count).to eq 1
        expect(CustomMaps::MapConfig.first.zoom_level).to eq map_config.zoom_level

        expect(CustomMaps::Layer.count).to eq 1
        expect(CustomMaps::Layer.first.title_multiloc).to eq layer.title_multiloc
      end
    end

    it 'includes volunteers' do
      cause = create(:cause)
      volunteer = create(:user)
      cause.volunteers.create!(user: volunteer)

      template = service.export cause.phase.project, anonymize_users: false, include_ideas: true

      expect(template['models']['volunteering/volunteer'].size).to eq 1
      expect(template['models']['volunteering/volunteer'].first).to match({
        'created_at' => an_instance_of(String),
        'updated_at' => an_instance_of(String),
        'cause_ref' => hash_including(
          'title_multiloc' => cause.title_multiloc,
          'description_multiloc' => cause.description_multiloc,
          'ordering' => cause.ordering
        ),
        'user_ref' => hash_including(
          'first_name' => volunteer.first_name,
          'last_name' => volunteer.last_name,
          'email' => volunteer.email
        )
      })
    end

    it 'includes events' do
      event = create(:event)
      attendee = create(:user)
      event.attendances.create!(attendee: attendee)

      template = service.export event.project, anonymize_users: false, include_ideas: true

      expected_event = {
        'title_multiloc' => event.title_multiloc,
        'description_multiloc' => event.description_multiloc,
        'location_multiloc' => event.location_multiloc,
        'location_point_geojson' => event.location_point_geojson,
        'online_link' => event.online_link,
        'address_1' => event.address_1,
        'address_2_multiloc' => event.address_2_multiloc,
        'using_url' => event.using_url,
        'attend_button_multiloc' => event.attend_button_multiloc
      }
      expect(template['models']['event'].size).to eq 1
      expect(template['models']['event'].first).to match(hash_including(expected_event))
      expect(template['models']['events/attendance'].size).to eq 1
      expect(template['models']['events/attendance'].first).to match({
        'created_at' => an_instance_of(String),
        'updated_at' => an_instance_of(String),
        'event_ref' => hash_including(expected_event),
        'attendee_ref' => hash_including(
          'first_name' => attendee.first_name,
          'last_name' => attendee.last_name,
          'email' => attendee.email
        )
      })
    end

    it 'includes cosponsorships and their cosponsors' do
      idea = create(:idea)
      cosponsor = create(:user)
      create(:cosponsorship, idea: idea, user: cosponsor, status: 'accepted')

      template = service.export idea.project, anonymize_users: false, include_ideas: true

      expect(template['models']['cosponsorship'].size).to eq 1
      expect(template['models']['cosponsorship'].first).to match({
        'status' => 'accepted',
        'created_at' => an_instance_of(String),
        'updated_at' => an_instance_of(String),
        'idea_ref' => hash_including('title_multiloc' => idea.title_multiloc),
        'user_ref' => hash_including(
          'first_name' => cosponsor.first_name,
          'last_name' => cosponsor.last_name,
          'email' => cosponsor.email
        )
      })
      # The cosponsor is neither author nor commenter, so it's only carried over
      # because cosponsorships pull their users into the export.
      expect(template['models']['user'].map { |u| u['email'] }).to include(cosponsor.email)
    end

    it 'includes Files engine files, their project join and attachments' do
      idea = create(:idea)
      project = idea.project
      project_file = create(:file, name: 'proj.pdf', projects: [project])
      create(:file_attachment, file: project_file, attachable: project)
      idea_file = create(:file, name: 'idea.pdf', projects: [project])
      create(:file_attachment, file: idea_file, attachable: idea)

      # Imports into the same tenant, so anonymize users to avoid email collisions.
      template = service.export project, include_ideas: true

      expect(template['models']['files/file'].size).to eq 2
      expect(template['models']['files/files_project'].size).to eq 2
      expect(template['models']['files/file_attachment'].size).to eq 2

      create(:idea_status_proposed) # the copied idea re-derives its (uncopied) status on import
      copied_project = service.import template

      expect(copied_project.files.pluck(:name)).to match_array(%w[proj.pdf idea.pdf])
      expect(copied_project.file_attachments.count).to eq 1
      expect(copied_project.ideas.first.file_attachments.count).to eq 1
      # The uploader (unrelated to the idea graph) is pulled in so its ref resolves.
      expect(copied_project.files.filter_map(&:uploader)).to be_present
    end

    it 'copies anonymized users with demographic answers reusing the registration fields' do
      gender_field = create(:custom_field_gender, :with_options)
      birthyear_field = create(:custom_field_birthyear)
      author = create(:user, custom_field_answers: [
        build(:custom_field_answer, custom_field: gender_field, value: 'female'),
        build(:custom_field_answer, custom_field: birthyear_field, value: 1984),
        build(:custom_field_answer, custom_field: create(:custom_field, key: 'postal_code'), value: '1000')
      ])
      idea = create(:idea, author: author)

      template = service.export idea.project, include_ideas: true

      yml_author = template['models']['user'].first
      author_answers = template['models']['custom_field_answer'].select { |answer| answer['answerable_ref'].equal?(yml_author) }
      expect(author_answers.map { |answer| answer.values_at('key', 'value') }).to contain_exactly(
        %w[gender female],
        ['birthyear', 1984]
      )
      registration_codes = template['models']['custom_field'].filter_map { |field| field['code'] if field['resource_type'] == 'User' }
      expect(registration_codes).to contain_exactly('gender', 'birthyear')

      create(:idea_status_proposed)
      copied_project = nil
      expect { copied_project = service.import template }.not_to change(CustomField.registration, :count)
      copied_author = copied_project.ideas.first.author
      expect(copied_author.custom_field_answers.pluck(:custom_field_id, :key, :value)).to contain_exactly(
        [gender_field.id, 'gender', 'female'],
        [birthyear_field.id, 'birthyear', 1984]
      )
    end

    it 'drops the demographic answers when the target has no matching registration fields' do
      create(:custom_field_gender, :with_options)
      create(:custom_field_birthyear)
      idea = create(:idea, author: create(:user))

      template = service.export idea.project, include_ideas: true

      CustomField.registration.destroy_all
      create(:idea_status_proposed)
      copied_project = nil
      expect { copied_project = service.import template }.not_to change(CustomField.registration, :count)
      expect(copied_project.ideas.first.author.custom_field_answers).to be_empty
    end

    it 'copies non-anonymized users with their registration answers, reusing the registration fields' do
      gender_field = create(:custom_field_gender, :with_options)
      postal_code_field = create(:custom_field, resource_type: 'User', key: 'postal_code')
      create(:custom_field, resource_type: 'User', key: 'unanswered')
      author = create(:user, custom_field_answers: [
        build(:custom_field_answer, key: 'gender', value: 'female', custom_field: gender_field),
        build(:custom_field_answer, key: 'postal_code', value: '1000', custom_field: postal_code_field)
      ])
      idea = create(:idea, author: author)

      template = service.export idea.project, anonymize_users: false, include_ideas: true

      registration_keys = template['models']['custom_field'].filter_map { |field| field['key'] if field['resource_type'] == 'User' }
      expect(registration_keys).to contain_exactly('gender', 'postal_code', 'unanswered')

      create(:tenant).switch do
        create(:idea_status_proposed)
        target_gender_field = create(:custom_field_gender, :with_options)
        target_postal_code_field = create(:custom_field, resource_type: 'User', key: 'postal_code')
        copied_project = nil
        expect { copied_project = service.import template }.not_to change(CustomField.registration, :count)
        copied_author = copied_project.ideas.first.author
        expect(copied_author.custom_field_answers.pluck(:custom_field_id, :key, :value)).to contain_exactly(
          [target_gender_field.id, 'gender', 'female'],
          [target_postal_code_field.id, 'postal_code', '1000']
        )
      end
    end

    it 'includes phases with no end date' do
      project = create(:project_with_active_ideation_phase)
      project.phases.last.update!(end_at: nil)

      template = service.export project, anonymize_users: false, include_ideas: true

      expect(template['models']['phase'].size).to eq 1
      expect(template['models']['phase'].last[:end_at]).to be_nil
    end

    describe 'when copying records for models that use acts_as_list gem' do
      it 'copies exact :ordering values' do
        project = create(:single_phase_ideation_project)
        custom_form = create(
          :custom_form,
          participation_context_id: project.id,
          participation_context_type: 'Project'
        )
        create_list(
          :custom_field_select,
          5,
          :with_options,
          resource_type: 'CustomForm',
          resource_id: custom_form.id,
          ordering: rand(10) # Introduce some randomness, with the acts_as_list gem handling collisions & sequencing
        )

        template = service.export project
        copied_project = service.import template

        expect(copied_project.custom_form.custom_fields.order(:key).pluck(:ordering))
          .to eq(project.custom_form.custom_fields.order(:key).pluck(:ordering))
      end
    end

    it 'can limit the number of ideas copied' do
      project = create(:project_with_active_ideation_phase, title_multiloc: { en: 'ENGLISH PROJECT', 'fr-FR': 'FRENCH PROJECT' })
      create_list(:idea, 5, project: project, phases: project.phases)

      template = service.export project, anonymize_users: false, include_ideas: true, max_ideas: 2

      # Switch to another platform with different multiple locales
      tenant = create(:tenant)
      tenant.switch do
        create(:idea_status_proposed)

        copied_project = service.import template
        expect(copied_project.ideas.count).to eq 2
      end
    end

    it 'copies an idea that was moved from another project, without its phase and basket of that project' do
      create(:idea_status_proposed)
      other_project = create(:single_phase_budgeting_project)
      idea = create(:idea, project: other_project, phases: other_project.phases)
      create(:baskets_idea, idea: idea, basket: create(:basket, phase: other_project.phases.first))
      project = create(:project_with_active_ideation_phase)
      idea.update_columns(project_id: project.id)

      template = service.export project, include_ideas: true

      expect(template['models']['ideas_phase']).to be_empty
      expect(template['models']['baskets_idea']).to be_empty
      expect(service.import(template).ideas.sole.phases).to be_empty
    end

    context 'with machine translations' do
      before { create(:idea_status, code: 'proposed') }

      it 'translates from a single locale to a single locale' do
        # Single locale setup
        configure_platform_locales ['en']

        project = create(:project_with_active_ideation_phase, title_multiloc: { en: 'ENGLISH PROJECT' })
        create(:idea, project: project, phases: project.phases, author: create(:user, locale: 'en', bio_multiloc: { en: 'ENGLISH BIO' }))
        template = service.export project, anonymize_users: false, include_ideas: true

        # Switch to a platform with a different locale
        tenant = create(:tenant)
        tenant.switch do
          create(:idea_status_proposed)
          configure_platform_locales ['fr-FR']

          copied_project = service.import template
          expect(copied_project.title_multiloc).to eq({ 'fr-FR' => 'TRANSLATED: ENGLISH PROJECT' })

          # Changes the locale of users, but removes their bios
          expect(copied_project.ideas.first.author.locale).to eq 'fr-FR'
          expect(copied_project.ideas.first.author.bio_multiloc).to eq({})

          # Adds a project import record
          project_import = BulkImportIdeas::ProjectImport.last
          expect(project_import.import_type).to eq 'project_copy'
          expect(project_import.log).to eq [
            'Copied project: TRANSLATED: ENGLISH PROJECT',
            'Translated strings: 6',
            'Translated chars: 248',
            'Models translated - project: 1, phase: 1, idea: 1'
          ]
        end
      end

      it 'translates from a single locale to multiple locales' do
        # Single locale setup
        configure_platform_locales ['en']

        project = create(:project_with_active_ideation_phase, title_multiloc: { en: 'ENGLISH PROJECT' })
        create(:idea, project: project, phases: project.phases, author: create(:user, locale: 'en', bio_multiloc: { en: 'ENGLISH BIO' }))
        template = service.export project, anonymize_users: false, include_ideas: true

        # Switch to a platform with multiple locales
        tenant = create(:tenant)
        tenant.switch do
          create(:idea_status_proposed)
          configure_platform_locales %w[en fr-FR]

          copied_project = service.import template
          expect(copied_project.title_multiloc).to eq({ 'en' => 'ENGLISH PROJECT', 'fr-FR' => 'TRANSLATED: ENGLISH PROJECT' })

          # Does not change the locale of users or their bios
          expect(copied_project.ideas.first.author.locale).to eq 'en'
          expect(copied_project.ideas.first.author.bio_multiloc).to eq({ 'en' => 'ENGLISH BIO' })
        end
      end

      it 'translates from a multiple locales to multiple locales' do
        # Set config to two locales
        configure_platform_locales %w[en fr-FR]

        project = create(:project_with_active_ideation_phase, title_multiloc: { en: 'ENGLISH PROJECT', 'fr-FR': 'FRENCH PROJECT' })
        create(:idea, title_multiloc: { 'fr-FR' => 'FRENCH IDEA' }, author: create(:user, locale: 'en'), project: project, phases: project.phases)

        template = service.export project, anonymize_users: false, include_ideas: true

        # Switch to another platform with different multiple locales
        tenant = create(:tenant)
        tenant.switch do
          create(:idea_status_proposed)
          configure_platform_locales %w[en fr-FR de-DE]

          copied_project = service.import template
          expect(copied_project.title_multiloc).to eq({ 'en' => 'ENGLISH PROJECT', 'fr-FR' => 'FRENCH PROJECT', 'de-DE' => 'TRANSLATED: ENGLISH PROJECT' })
          expect(copied_project.ideas.first.title_multiloc).to eq({ 'en' => 'TRANSLATED: FRENCH IDEA', 'fr-FR' => 'FRENCH IDEA', 'de-DE' => 'TRANSLATED: FRENCH IDEA' })
        end
      end
    end

    context 'when project is in a space' do
      it 'sets the given space_id' do
        project = create(:project, space: create(:space))
        dest_space = create(:space)
        template = service.export project, local_copy: true, space_id: dest_space.id
        copied_project = service.import template, local_copy: true

        expect(copied_project.space_id).to eq dest_space.id
      end

      context 'when no space_id is given' do
        where(:local_copy) { [true, false] }

        with_them do
          it 'does not copy the space_id' do
            project = create(:project, space: create(:space))
            template = service.export project, local_copy: local_copy
            copied_project = service.import template, local_copy: local_copy

            expect(copied_project.space_id).to be_nil
          end
        end
      end
    end

    # A project can be copied onto a platform whose features differ from the source's.
    # The prescreening_mode travels with the phase, but only takes effect where the
    # target platform has the corresponding feature.
    describe 'a phase with a prescreening_mode' do
      let(:project) do
        SettingsService.new.activate_feature!('prescreening_ideation')
        create(:project).tap do |project|
          create(:phase, project: project, prescreening_mode: 'all')
        end
      end

      it 'copies the mode, without it taking effect where the target lacks the feature' do
        template = service.export project, local_copy: false
        SettingsService.new.deactivate_feature!('prescreening_ideation')

        copied_project = service.import template, local_copy: false

        copied_phase = copied_project.phases.first
        expect(copied_phase.prescreening_mode).to eq 'all'
        expect(copied_phase.prescreening_all?).to be false
      end

      it 'copies the mode, and it takes effect where the target has the feature' do
        template = service.export project, local_copy: false

        copied_project = service.import template, local_copy: false

        copied_phase = copied_project.phases.first
        expect(copied_phase.prescreening_mode).to eq 'all'
        expect(copied_phase.prescreening_all?).to be true
      end
    end
  end

  private

  # Stubbed to avoid hitting Google API in tests & also helps understand which language was the source for translation
  def stub_translations
    allow_any_instance_of(MachineTranslations::MachineTranslationService).to receive(:translate) do |_, text, _from, _to|
      "TRANSLATED: #{text}"
    end
  end

  def configure_platform_locales(locales)
    settings = AppConfiguration.instance.settings
    settings['core']['locales'] = locales
    AppConfiguration.instance.update!(settings: settings)
  end

  describe 'import of a template that an export does not write' do
    let!(:template) { described_class.new.export(create(:project_with_active_ideation_phase)) }

    it 'imports the template as exported' do
      expect { service.import(template) }.to change(Project, :count).by(1)
    end

    describe 'refused templates' do
      using RSpec::Parameterized::TableSyntax

      add_option_to_registration_field = lambda do |template|
        field = { 'resource_type' => 'User', 'code' => 'gender', 'key' => 'gender' }
        template['models']['custom_field'] << field
        template['models']['custom_field_option'] << { 'custom_field_ref' => field, 'key' => 'option' }
      end

      where(:description, :edit) do
        'a model that is not exported' | ->(template) { template['models']['static_page'] = [{ 'title_multiloc' => { 'en' => 'Page' }, 'code' => 'custom' }] }
        'another spelling of an exported model' | ->(template) { template['models']['Phase'] = template['models'].delete('phase') }
        'a model name that is not a string' | ->(template) { template['models'][:phase] = template['models'].delete('phase') }
        'an attribute that is not exported' | ->(template) { template['models']['phase'].first['ideas_count'] = 5 }
        'an attribute name that is not a string' | ->(template) { template['models']['phase'].first[:title_multiloc] = { 'en' => 'Phase' } }
        'an attribute of a nested record that is not exported' | ->(template) { template['models']['project'].first['admin_publication_attributes']['ordering'] = 3 }
        'an attribute of a nested list that is not exported' | ->(template) { template['models']['project'].first['text_images_attributes'] = [{ 'imageable_field' => 'description_multiloc', 'ordering' => 3 }] }
        'a nested list that is a single record' | ->(template) { template['models']['project'].first['text_images_attributes'] = { 'imageable_field' => 'description_multiloc' } }
        'a nested record that is a list' | ->(template) { template['models']['project'].first['admin_publication_attributes'] = [{ 'publication_status' => 'published' }] }
        'a record of a nested list that is not a hash' | ->(template) { template['models']['project'].first['text_images_attributes'] = ['text image'] }
        'a record that is not a hash' | ->(template) { template['models']['phase'] << 'phase' }
        'records that are not a list' | ->(template) { template['models']['phase'] = template['models']['phase'].first }
        'a record without the record it belongs to' | ->(template) { template['models']['phase'].first.delete('project_ref') }
        'a record that belongs to something that is not a record' | ->(template) { template['models']['phase'].first['project_ref'] = 'project' }
        'a file that is not a file of the project' | ->(template) { template['models']['files/file'] << { 'name' => 'file.pdf' } }
        'a form field without its form' | ->(template) { template['models']['custom_field'] << { 'resource_type' => 'CustomForm', 'key' => 'field' } }
        'a form field of something that is not a form' | ->(template) { template['models']['custom_field'] << { 'resource_type' => 'CustomForm', 'resource_ref' => template['models']['phase'].first, 'key' => 'field' } }
        'an option of a registration field' | add_option_to_registration_field
        'a space' | ->(template) { template['models']['project'].first['space_id'] = SecureRandom.uuid }
        'an internal role' | ->(template) { template['models']['project'].first['internal_role'] = 'community_monitor' }
        'no project' | ->(template) { template['models']['project'] = [] }
        'two projects' | ->(template) { template['models']['project'] << template['models']['project'].first.dup }
        'another top-level key' | ->(template) { template['settings'] = {} }
        'file ids that are not strings' | ->(template) { template['source_file_ids'] = [{ 'id' => 1 }] }
        'models that are not a hash' | ->(template) { template['models'] = template['models'].to_a }
      end

      with_them do
        it 'refuses the template, and creates nothing' do
          edit.call(template)

          expect { service.import(template) }
            .to raise_error(described_class::UnsupportedTemplateError)
            .and not_change(Project, :count)
            .and not_change(Phase, :count)
            .and not_change(StaticPage, :count)
        end
      end
    end

    it 'refuses a template that is not a hash' do
      expect { service.import([template]) }.to raise_error(described_class::UnsupportedTemplateError)
    end

    it 'names the first unsupported parts' do
      template['models']['static_page'] = []
      template['models']['phase'].first['ideas_count'] = 5

      expect { service.import(template) }.to raise_error(
        described_class::UnsupportedTemplateError,
        '2 unsupported, starting with models.phase.ideas_count, models.static_page'
      )
    end

    it 'accepts a space and an internal role in a copy on the same platform' do
      template['models']['project'].first.merge!('space_id' => SecureRandom.uuid, 'internal_role' => 'community_monitor')

      expect { service.refuse_unsupported_template!(template, local_copy: true) }.not_to raise_error
    end

    it 'does not change the template it accepts' do
      expect { service.refuse_unsupported_template!(template) }.not_to(change { Marshal.dump(template) })
    end
  end
end
