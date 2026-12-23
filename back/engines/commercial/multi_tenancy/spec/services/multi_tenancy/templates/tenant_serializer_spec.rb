# frozen_string_literal: true

require 'rails_helper'

describe MultiTenancy::Templates::TenantSerializer do
  subject(:tenant_serializer) do
    described_class.new(Tenant.current, uploads_full_urls: true)
  end

  describe '#run' do
    it 'successfully generates a tenant template from a given tenant' do
      load Rails.root.join('db/seeds.rb')
      localhost = Tenant.find_by(host: 'localhost')
      localhost.switch { MultiTenancy::Seeds::Runner.new.execute }

      tenant_serializer = described_class.new(localhost, uploads_full_urls: true)
      template = tenant_serializer.run(deserializer_format: true)

      locales = localhost.configuration.settings('core', 'locales')
      tenant = create(:tenant, locales: locales)

      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)
        expect(ContentBuilder::Layout.where(code: 'homepage').count).to be 1
        expect(Area.count).to be > 0
        expect(Comment.count).to be > 0
        expect(InternalComment.count).to be > 0
        expect(CustomField.count).to be > 0
        expect(CustomFieldOption.count).to be > 0
        expect(CustomForm.count).to be > 0
        expect(Event.count).to be > 0
        expect(EventImage.count).to be > 0
        expect(Events::Attendance.count).to be > 0
        expect(IdeaStatus.count).to be > 0
        expect(Reaction.count).to be > 0
        expect(EmailCampaigns::UnsubscriptionToken.count).to be > 0
        expect(Volunteering::Cause.count).to be 5
        expect(Volunteering::Volunteer.count).to be > 0
        expect(CustomMaps::MapConfig.count).to be 2
        expect(CustomMaps::Layer.count).to be 2
        expect(StaticPage.count).to be > 0
        expect(Space.count).to be > 0
      end
    end

    it 'round-trips a custom field with its matrix statements into a new tenant' do
      create(:custom_field_matrix_linear_scale, :for_custom_form)
      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant, locales: AppConfiguration.instance.settings('core', 'locales'))
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        matrix_field = CustomField.find_by(input_type: 'matrix_linear_scale')
        expect(matrix_field).to be_present
        statements = matrix_field.matrix_statements.order(:ordering)
        expect(statements.pluck(:key)).to eq(%w[send_more_animals_to_space ride_bicycles_more_often])
        expect(statements.first.title_multiloc).to eq('en' => 'We should send more animals into space')
      end
    end

    it 'round-trips survey logic on a matrix statement into a new tenant' do
      form = create(:custom_form, participation_context: create(:native_survey_phase))
      page = create(:custom_field_page, resource: form, key: 'page_with_logic')
      matrix = create(:custom_field_matrix_linear_scale, resource: form, key: 'matrix_with_logic')
      create(:custom_field_form_end_page, resource: form)
      statement = matrix.matrix_statements.last
      store_field_logic(page, { 'jumps' => [statement_jump(statement, :one_of, [2], goto: 'end')], 'next' => 'end' })
      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant, locales: AppConfiguration.instance.settings('core', 'locales'))
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        new_statement = CustomField.find_by!(key: 'matrix_with_logic').matrix_statements.find_by!(key: statement.key)
        expect(CustomField.find_by!(key: 'page_with_logic').logic).to eq(
          { 'jumps' => [statement_jump(new_statement, :one_of, [2], goto: 'end')], 'next' => 'end' }
        )
      end
    end

    it "doesn't include title_multiloc for NavBarItems without custom copy" do
      create(:nav_bar_item, code: 'home', title_multiloc: nil)
      template = tenant_serializer.run(deserializer_format: true)

      home_attributes = template.dig('models', 'nav_bar_item').find { |item| item['code'] == 'home' }
      expect(home_attributes['title_multiloc']).to be_blank
    end

    it 'preserves nav bar item references to project folders' do
      folder = create(:project_folder, title_multiloc: { 'en' => 'My folder' })
      create(:nav_bar_item, project_folder: folder, static_page: nil, title_multiloc: { 'en' => 'Folder link' })

      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant, locales: AppConfiguration.instance.settings('core', 'locales'))
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)
        nav_bar_item = NavBarItem.find_by(title_multiloc: { 'en' => 'Folder link' })
        expect(nav_bar_item.project_folder.title_multiloc).to eq({ 'en' => 'My folder' })
      end
    end

    it 'can deal with nested admin publications in projects' do
      create(:project, title_multiloc: { 'en' => 'top-project' })
      create(
        :project,
        title_multiloc: { 'en' => 'nested-project' },
        folder: create(:project_folder, title_multiloc: { 'en' => 'folder' }).tap do |folder|
          folder.admin_publication.move_to_bottom
        end
      )

      serializer = described_class.new(Tenant.current, uploads_full_urls: true)
      template = serializer.run(deserializer_format: true)

      tenant = create(:tenant, locales: AppConfiguration.instance.settings('core', 'locales'))
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)
        expect(Project.count).to eq 2
        expect(AdminPublication.count).to eq 3
        expect(ProjectFolders::Folder.count).to eq 1
        top_project = Project.find_by(title_multiloc: { 'en' => 'top-project' })
        folder = ProjectFolders::Folder.find_by(title_multiloc: { 'en' => 'folder' })
        nested_project = Project.find_by(title_multiloc: { 'en' => 'nested-project' })
        expect(top_project.admin_publication.ordering).to eq 0
        expect(folder.admin_publication.ordering).to eq 1
        expect(nested_project.admin_publication.ordering).to eq 0
        expect(nested_project.folder).to eq folder
      end
    end

    # TODO: Re-enable after fixing inconsistent data on templates.
    # it "fails when there's a missing publication" do
    #   create(:project).admin_publication.delete

    #   expect do
    #     serializer = described_class.new(Tenant.current, uploads_full_urls: true)
    #     template = serializer.run(deserializer_format: true)

    #     tenant = create(:tenant, locales: AppConfiguration.instance.settings('core', 'locales'))
    #     tenant.switch do
    #       MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)
    #     end
    #   end.to raise_error(RuntimeError) # Error class subject to change
    # end

    it 'can deal with missing authors' do
      idea = create(:idea, author: nil)
      create(:comment, idea: idea)

      serializer = described_class.new(Tenant.current, uploads_full_urls: true)
      template = serializer.run(deserializer_format: true)

      tenant = create(:tenant, locales: AppConfiguration.instance.settings('core', 'locales'))
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)
        expect(Comment.count).to eq 1
      end
    end

    it 'includes a reference to an existing static_page header_bg' do
      create(:static_page, header_bg: Rails.root.join('spec/fixtures/header.jpg').open)

      template = tenant_serializer.run(deserializer_format: true)

      expect(template['models']).to be_present
      expect(template.dig('models', 'static_page', 0, 'remote_header_bg_url')).to match(%r{/uploads/.*/static_page/header_bg/.*.jpg})
    end

    it 'successfully copies over cosponsorships' do
      proposal = create(:proposal, title_multiloc: { en: 'proposal-1' })
      user = create(:user, email: 'user-1@g.com')
      create(:cosponsorship, user: user, idea: proposal)

      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant)
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        expect(Cosponsorship.count).to be 1

        cosponsorship = Cosponsorship.first
        expect(cosponsorship.user.email).to eq user.email
        expect(cosponsorship.idea.title_multiloc).to eq proposal.title_multiloc
      end
    end

    it 'successfully copies over Files engine files, projects and attachments' do
      project = create(:single_phase_ideation_project)
      phase = project.phases.first
      idea = create(:idea, project: project, phases: [phase])

      project_file = create(:file, name: 'project.pdf', projects: [project])
      create(:file_attachment, file: project_file, attachable: project)
      phase_file = create(:file, name: 'phase.pdf', projects: [project])
      create(:file_attachment, file: phase_file, attachable: phase)
      idea_file = create(:file, name: 'idea.pdf', projects: [project])
      create(:file_attachment, file: idea_file, attachable: idea)

      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant)
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        new_project = Project.sole
        expect(new_project.files.pluck(:name)).to match_array(%w[project.pdf phase.pdf idea.pdf])
        expect(new_project.attached_files.sole.content.file).to be_present

        expect(new_project.file_attachments.count).to eq 1
        expect(new_project.phases.sole.file_attachments.count).to eq 1
        expect(Idea.sole.file_attachments.count).to eq 1
      end
    end

    it 'successfully copies over project global topics' do
      project = create(:project)
      global_topic = create(:global_topic)
      project.global_topics << global_topic

      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant)
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        expect(Project.count).to be 1
        new_project = Project.first
        expect(new_project.global_topics.map(&:title_multiloc)).to eq [global_topic.title_multiloc]
      end
    end

    it 'successfully copies over a project report with its project link' do
      project = create(:project)
      create(:report, project: project, name: 'Project report')

      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant)
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        expect(Project.count).to be 1
        report = ReportBuilder::Report.find_by(name: 'Project report')
        expect(report).to be_present
        expect(report.project).to eq Project.first
      end
    end

    it 'successfully copies over a project-scoped static page with its project link' do
      project = create(:project)
      create(:static_page, :project_scoped, project: project, title_multiloc: { 'en' => 'Project about' },
        top_info_section_multiloc: { 'en' => '<p>About this project</p>' })

      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant)
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        expect(Project.count).to be 1
        page = StaticPage.find_by("title_multiloc->>'en' = 'Project about'")
        expect(page).to be_present
        expect(page.project).to eq Project.first
        expect(page.top_info_section_multiloc['en']).to include('About this project')
      end
    end

    it 'successfully copies over email campaign consents and campaign groups' do
      campaign = create(:manual_campaign)
      group = create(:group)
      create(:campaigns_group, campaign: campaign, group: group)
      consent_user = create(:user, email: 'consenter@example.com')
      create(:consent, user: consent_user, campaign_type: 'EmailCampaigns::Campaigns::Manual', consented: false)

      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant)
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        expect(EmailCampaigns::CampaignsGroup.count).to be 1
        campaigns_group = EmailCampaigns::CampaignsGroup.first
        expect(campaigns_group.campaign.subject_multiloc).to eq campaign.subject_multiloc
        expect(campaigns_group.group.title_multiloc).to eq group.title_multiloc

        consent = EmailCampaigns::Consent.find_by(user: User.find_by(email: consent_user.email))
        expect(consent.campaign_type).to eq 'EmailCampaigns::Campaigns::Manual'
        expect(consent.consented).to be false
      end
    end

    it 'successfully copies over native surveys and responses' do
      create(:idea_status_proposed)

      timeline_project = create(:project_with_future_native_survey_phase)
      survey_phase = timeline_project.phases.last
      ideation_phase = create(:phase, participation_method: 'ideation', project: timeline_project)
      form = create(:custom_form, participation_context: survey_phase)
      field = create(:custom_field, :for_custom_form, resource: form)

      create(:idea, project: timeline_project, phases: [ideation_phase])
      create(:idea, project: timeline_project, phases: [survey_phase], creation_phase: survey_phase, custom_field_answers: [build(:custom_field_answer, custom_field: field, value: 'My value')])

      template = tenant_serializer.run(deserializer_format: true)

      tenant = create(:tenant)
      tenant.switch do
        create(:idea_status_proposed)
        expect(Project.count).to eq 0

        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        expect(Project.count).to eq 1
        expect(Idea.count).to eq 2

        new_timeline_project = Project.first
        new_survey_phase = new_timeline_project.phases.order(:start_at).last
        expect(new_timeline_project.ideas.map(&:creation_phase_id)).to contain_exactly(nil, new_survey_phase.id)
        expect(new_survey_phase.custom_form.custom_fields.pluck(:input_type)).to eq ['text']
        new_field = new_survey_phase.custom_form.custom_fields.first
        expect(new_survey_phase.ideas_count).to eq 1
        expect(new_survey_phase.ideas.first.answer_for_key(new_field.key)&.value).to eq 'My value'
      end
    end

    it 'leaves survey logic out of the template (currently existing bug, B10)' do
      survey_phase = create(:native_survey_phase)
      form = create(:custom_form, participation_context: survey_phase)
      page = create(:custom_field_page, resource: form, key: 'page_with_logic')
      create(:custom_field_form_end_page, resource: form)
      store_logic(form, page.id => { next: 'end' })
      expect(FormLogicNextPage.where(page_id: page.id)).to exist

      template = tenant_serializer.run(deserializer_format: true)

      exported_page = template['models']['custom_field'].find { |field| field['key'] == 'page_with_logic' }
      expect(exported_page).to be_present
      expect(exported_page).not_to have_key('logic')
    end

    it 'successfully exports custom field' do
      description_multiloc = { 'en' => '<img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />' }
      field = create(:custom_field_page, :for_custom_form, description_multiloc: description_multiloc)

      template = tenant_serializer.run(deserializer_format: true)

      expect(template['models']['custom_field'].size).to eq 1
      expect(template['models']['custom_field'].first).to match hash_including(
        'key' => field.key,
        'input_type' => field.input_type,
        'title_multiloc' => field.title_multiloc,
        'random_option_ordering' => field.random_option_ordering,
        'dropdown_layout' => field.dropdown_layout,
        'description_multiloc' => field.description_multiloc,
        'page_layout' => field.page_layout
      )
    end

    it 'successfully exports map config & layers related to a custom field' do
      field = create(:custom_field_multipoint, :for_custom_form)
      map_config = create(:map_config, :with_positioning, :with_geojson_layers, mappable: field)
      layer = map_config.layers.first

      template = tenant_serializer.run(deserializer_format: true)

      expect(template['models']['custom_field'].size).to eq 1
      expect(template['models']['custom_maps/map_config'].first).to match hash_including(
        'created_at' => an_instance_of(String),
        'updated_at' => an_instance_of(String),
        'mappable_ref' => hash_including('resource_ref' => an_instance_of(Hash)),
        'center_geojson' => map_config.center_geojson
      )
      expect(template['models']['custom_maps/layer'].first).to match hash_including(
        'created_at' => an_instance_of(String),
        'updated_at' => an_instance_of(String),
        'map_config_ref' => hash_including('mappable_ref' => an_instance_of(Hash)),
        'geojson' => layer.geojson
      )
    end

    it 'successfully exports custom field option images' do
      field = create(:custom_field_select, :for_custom_form)
      option = create(:custom_field_option, custom_field: field, image: create(:custom_field_option_image))
      template = tenant_serializer.run(deserializer_format: true)

      expect(template['models']['custom_field_option_image'].size).to eq 1
      expect(template['models']['custom_field_option_image'].first).to match hash_including(
        'created_at' => an_instance_of(String),
        'updated_at' => an_instance_of(String),
        'custom_field_option_ref' => hash_including('custom_field_ref' => an_instance_of(Hash)),
        'remote_image_url' => an_instance_of(String),
        'ordering' => option.image.ordering
      )
    end

    it 'skips custom field values with ID references' do
      project = create(:single_phase_native_survey_project)
      custom_form = create(:custom_form, participation_context: project.phases.first)
      supported_fields = %i[custom_field_number custom_field_linear_scale custom_field_rating custom_field_checkbox].map do |factory|
        create(factory, :for_custom_form, resource: custom_form)
      end
      unsupported_field = create(:custom_field, :for_custom_form, input_type: 'file_upload', resource: custom_form)
      create(:idea_status_proposed)
      response = create(:native_survey_response, project: project)
      response.custom_field_answers.build(key: supported_fields[0].key, value: 7, custom_field: supported_fields[0])
      response.custom_field_answers.build(key: supported_fields[1].key, value: 1, custom_field: supported_fields[1])
      response.custom_field_answers.build(key: unsupported_field.key, value: create(:file_upload, idea: response).id, custom_field: unsupported_field)
      response.custom_field_answers.build(key: supported_fields[2].key, value: false, custom_field: supported_fields[2])
      response.save!

      template = tenant_serializer.run(deserializer_format: true)

      expect(template['models']['idea'].size).to eq 1
      expect(template['models']['custom_field_answer'].map { |answer| answer.values_at('key', 'value') }).to contain_exactly(
        [supported_fields[0].key, 7],
        [supported_fields[1].key, 1],
        [supported_fields[2].key, false]
      )
    end

    it 'copies exact :ordering values of records for models that use acts_as_list gem' do
      project = create(:single_phase_volunteering_project, title_multiloc: { en: 'source project' })
      phase = project.phases.first
      create_list(
        :cause,
        5,
        phase: phase,
        ordering: rand(10) # Introduce some randomness, with the acts_as_list gem handling collisions & sequencing
      )

      ordering_of_source_causes = phase.causes.order(:title_multiloc['en']).pluck(:ordering)
      template = tenant_serializer.run(deserializer_format: true)
      tenant = create(:tenant, locales: AppConfiguration.instance.settings('core', 'locales'))

      Apartment::Tenant.switch(tenant.schema_name) do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)

        copied_phase = Project.find_by(title_multiloc: project.title_multiloc).phases.first
        expect(copied_phase.causes.order(:title_multiloc['en']).pluck(:ordering))
          .to eq(ordering_of_source_causes)
      end
    end

    it 'can deal with baskets - with or without users' do
      project = create(:single_phase_multiple_voting_project)
      idea = create(:idea, project: project)
      user = create(:user)
      basket1 = create(:basket, phase: project.phases.first, user: user)
      basket2 = create(:basket, phase: project.phases.first, user: nil)
      create(:baskets_idea, idea: idea, basket: basket1, votes: 1)
      create(:baskets_idea, idea: idea, basket: basket2, votes: 2)

      serializer = described_class.new(Tenant.current, uploads_full_urls: true)
      template = serializer.run(deserializer_format: true)

      tenant = create(:tenant, locales: AppConfiguration.instance.settings('core', 'locales'))
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)
        expect(Basket.count).to eq 2
        expect(BasketsIdea.count).to eq 2
        expect(BasketsIdea.all.pluck(:votes)).to contain_exactly(1, 2)
      end
    end

    it 'adds a unique ID to SSO users with no email address' do
      create(:user, email: nil, identities: [create(:identity, provider: 'fake_sso')])
      template = tenant_serializer.run(deserializer_format: true)

      # Main user
      expect(template['models']['user'].first['email']).not_to be_nil
      expect(template['models']['user'].first['unique_code']).to be_nil

      # SSO user added above
      expect(template['models']['user'].last['email']).to be_nil
      expect(template['models']['user'].last['unique_code']).not_to be_nil
    end

    it 'changes "verified" permissions to "user" permissions' do
      AppConfiguration.instance.settings['id_config'] = { allowed: true, enabled: true, id_methods: [{ name: 'fake_sso', enabled_for_verified_actions: true }] }
      AppConfiguration.instance.save!
      create(:permission, :by_admins_moderators)
      create(:permission, :by_verified)
      template = tenant_serializer.run(deserializer_format: true)
      expect(template['models']['permission'].first['permitted_by']).to eq 'admins_moderators' # Not changed
      expect(template['models']['permission'].last['permitted_by']).to eq 'users' # Changed
    end

    it 'successfully exports only manual campaigns with the context relationship' do
      _global_auto_campaign = create(:comment_on_your_comment_campaign)
      global_manual_campaign = create(:manual_campaign)
      phase = create(:ideation_phase)
      _context_auto_campaign = create(:comment_on_your_comment_campaign, context: phase)
      project = create(:project)
      context_manual_campaign = create(:manual_project_participants_campaign, context: project)

      template = tenant_serializer.run(deserializer_format: true)

      expect(template['models']['email_campaigns/campaign'].size).to eq 2
      expect(template['models']['email_campaigns/campaign']).to match array_including(
        hash_including(
          'type' => 'EmailCampaigns::Campaigns::Manual',
          'enabled' => global_manual_campaign.enabled,
          'sender' => global_manual_campaign.sender,
          'subject_multiloc' => global_manual_campaign.subject_multiloc,
          'body_multiloc' => global_manual_campaign.body_multiloc
        ),
        hash_including(
          'type' => 'EmailCampaigns::Campaigns::ManualProjectParticipants',
          'enabled' => context_manual_campaign.enabled,
          'sender' => context_manual_campaign.sender,
          'subject_multiloc' => context_manual_campaign.subject_multiloc,
          'body_multiloc' => context_manual_campaign.body_multiloc,
          'context_ref' => hash_including(
            'title_multiloc' => project.title_multiloc
          )
        )
      )

      tenant = create(:tenant, locales: AppConfiguration.instance.settings('core', 'locales'))
      tenant.switch do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(template)
        expect(EmailCampaigns::Campaign.count).to eq 2
      end
    end
  end
end
