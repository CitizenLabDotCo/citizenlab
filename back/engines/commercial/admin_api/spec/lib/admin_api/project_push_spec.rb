# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::ProjectPush do
  let(:area) { create(:area) }
  let(:plan) do
    {
      title_multiloc: { 'en' => 'The new square', 'xx' => 'ignored' },
      description_multiloc: { 'en' => "Trees and benches.\n\nTell us what you want <b>here</b>." },
      area_ids: [area.id],
      phases: [
        { title_multiloc: { 'en' => 'Your ideas' }, participation_method: 'ideation', start_at: '2027-03-01', end_at: '2027-04-30' },
        { title_multiloc: { 'en' => 'Vote' }, participation_method: 'voting', start_at: '2027-05-01', end_at: '2027-05-31' },
        { title_multiloc: { 'en' => 'A survey' }, participation_method: 'native_survey', placement_type: 'standalone', start_at: '2027-03-01' }
      ],
      events: [{ title_multiloc: { 'en' => 'A walk' }, date: '2027-03-14' }]
    }
  end

  def push(project = plan, pusher: { 'email' => 'ann@example.com', 'name' => 'Ann de Vries' })
    described_class.new(project, pusher: pusher).call
  end

  it 'makes an unpublished draft with the phases, the events and the areas of the plan' do
    answer = push

    project = Project.find(answer[:project])
    expect(project.admin_publication.publication_status).to eq 'draft'
    expect(project.title_multiloc).to eq('en' => 'The new square')
    expect(project.description_preview_multiloc).to eq('en' => "Trees and benches.\n\nTell us what you want <b>here</b>.")
    layout = ContentBuilder::Layout.find_by(content_buildable: project, code: ContentBuilder::ProjectPageLayoutService::CODE)
    expect(layout.craftjs_json.dig(ContentBuilder::ProjectPageLayoutService::INTRO_TEXT_ID, 'props', 'text'))
      .to eq('en' => '<p>Trees and benches.</p><p>Tell us what you want &lt;b&gt;here&lt;/b&gt;.</p>')
    expect(project.area_ids).to eq [area.id]
    expect(project.phases.map { [_1.participation_method, _1.placement_type, _1.start_date.to_s, _1.end_date&.to_s] }.sort_by { [_1[2], _1[0]] }).to eq [
      %w[ideation on_timeline 2027-03-01 2027-04-30],
      ['native_survey', 'standalone', '2027-03-01', nil],
      %w[voting on_timeline 2027-05-01 2027-05-31]
    ]
    expect(project.phases.find_by(participation_method: 'voting').voting_method).to eq 'single_voting'
    event = project.events.sole
    expect(event.title_multiloc).to eq('en' => 'A walk')
    expect(event.start_at.in_time_zone(Time.zone).to_date.to_s).to eq '2027-03-14'
  end

  it 'makes the person who pushed a moderator when they confirmed their email, as the admin UI would tell them' do
    ann = create(:user, email: 'Ann@Example.com')

    answer = nil
    expect { answer = push }.to have_enqueued_job(LogActivityJob).with(ann, 'project_moderation_rights_received', nil, anything, payload: { project_id: anything })

    expect(answer[:pusher]).to eq 'moderator'
    expect(UserRoleService.new.can_moderate_project?(Project.find(answer[:project]), ann.reload)).to be true
    expect(Invite.count).to eq 0
  end

  it 'gives no role to an account whose owner never proved the email, or that is blocked' do
    unconfirmed = create(:user, email: 'ann@example.com').tap { _1.update!(email_confirmed_at: nil) }
    blocked = create(:user, email: 'bob@example.com', block_end_at: 1.day.from_now)

    [unconfirmed, blocked].each do |user|
      answer = push(pusher: { 'email' => user.email })

      expect(answer[:pusher]).to eq 'not_added'
      expect(Project.find(answer[:project]).admin_publication.publication_status).to eq 'draft'
      expect(UserRoleService.new.can_moderate_project?(Project.find(answer[:project]), user.reload)).to be false
    end
  end

  it 'adds the role to an invitation that is still open, and renews it and sends it again' do
    invitee = create(:invited_user, email: 'ann@example.com')
    invitee.invitee_invite.update!(created_at: 29.days.ago, send_invite_email: false)

    answer = nil
    expect { answer = push }.to have_enqueued_job(LogActivityJob).with(invitee.invitee_invite, 'resent', nil, nil)

    expect(answer[:pusher]).to eq 'invited'
    expect(invitee.reload.roles).to include('type' => 'project_moderator', 'project_id' => answer[:project])
    expect(invitee.invitee_invite.reload).to have_attributes(created_at: be_within(1.minute).of(Time.current), send_invite_email: true)
  end

  it 'gives no role, and takes no seat, when the platform has no free moderator seat' do
    config = AppConfiguration.instance
    config.settings['core'].merge!('maximum_moderators_number' => 0, 'additional_moderators_number' => 0)
    config.save!
    ann = create(:user, email: 'ann@example.com')

    expect(push[:pusher]).to eq 'no_seat'
    expect(push(pusher: { 'email' => 'new@example.com' })[:pusher]).to eq 'no_seat'
    expect(ann.reload.roles).to eq []
    expect(User.find_by_cimail('new@example.com')).to be_nil
    expect(AppConfiguration.instance.settings('core', 'additional_moderators_number')).to eq 0
    expect(Project.count).to eq 2
  end

  it 'keeps the date of an invitation from before invitations expired, so that it still never expires' do
    invitee = create(:invited_user, email: 'ann@example.com')
    invitee.invitee_invite.update_columns(created_at: Time.zone.local(2022, 1, 1))

    expect(push[:pusher]).to eq 'invited'
    DeleteInvitesJob.new.run(31.days.from_now)

    expect(invitee.invitee_invite.reload.created_at.year).to eq 2022
    expect(User.exists?(invitee.id)).to be true
  end

  it 'answers invited for an admin who has not accepted the invitation yet' do
    create(:invited_user, email: 'ann@example.com', roles: [{ 'type' => 'admin' }])

    expect(push[:pusher]).to eq 'invited'
  end

  it 'gives Go Vocal staff the role when the seats are full: they take no seat' do
    config = AppConfiguration.instance
    config.settings['core'].merge!('maximum_moderators_number' => 0, 'additional_moderators_number' => 0)
    config.save!
    create(:user, email: 'staff@govocal.com')

    expect(push(pusher: { 'email' => 'staff@govocal.com' })[:pusher]).to eq 'moderator'
  end

  it 'invites without a name that Engage refuses for a person' do
    expect(push(pusher: { 'email' => 'ann@example.com', 'name' => 'ann@example.com' })[:pusher]).to eq 'invited'
    expect(User.find_by_cimail('ann@example.com')).to have_attributes(first_name: nil, last_name: nil)
  end

  it 'takes an area named twice once' do
    project = Project.find(push(plan.merge(area_ids: [area.id, area.id]))[:project])

    expect(project.area_ids).to eq [area.id]
  end

  it 'refuses a date it cannot read, also a very long one' do
    expect { push(plan.merge(phases: [{ title_multiloc: { 'en' => 'Ideas' }, participation_method: 'ideation', start_at: '2' * 200 }])) }
      .to raise_error(AdminApi::Refused) { expect(_1.details).to eq('phases.0' => { start_at: [{ error: 'invalid' }] }) }
  end

  it 'answers moderator for an admin, who needs no role or seat' do
    admin = create(:admin, email: 'ann@example.com')
    admin.update!(email_confirmed_at: nil)

    expect(push[:pusher]).to eq 'moderator'
    expect(admin.reload.roles).to eq [{ 'type' => 'admin' }]
  end

  it 'takes a blank placement as one on the timeline' do
    plan[:phases] = [{ title_multiloc: { 'en' => 'Ideas' }, participation_method: 'ideation', placement_type: nil, start_at: '2027-03-01' }]

    expect(Project.find(push[:project]).phases.sole.placement_type).to eq 'on_timeline'
  end

  it 'makes the phases in the order of their dates, whatever the order of the plan' do
    plan[:phases] = [
      { title_multiloc: { 'en' => 'Vote' }, participation_method: 'voting', start_at: '2027-05-01' },
      { title_multiloc: { 'en' => 'Your ideas' }, participation_method: 'ideation', start_at: '2027-03-01', end_at: '2027-04-30' }
    ]

    project = Project.find(push[:project])

    expect(project.phases.order(:start_at).map { [_1.participation_method, _1.end_date&.to_s] }).to eq [%w[ideation 2027-04-30], ['voting', nil]]
  end

  it 'invites the person who pushed, as a moderator of the project, when the platform does not know them' do
    answer = push

    expect(answer[:pusher]).to eq 'invited'
    invitee = User.find_by_cimail('ann@example.com')
    expect(invitee).to have_attributes(invite_status: 'pending', first_name: 'Ann', last_name: 'de Vries')
    expect(invitee.roles).to include('type' => 'project_moderator', 'project_id' => answer[:project])
    expect(Invite.where(invitee: invitee).count).to eq 1
  end

  it 'refuses a push without a person' do
    expect { push(pusher: {}) }.to raise_error(AdminApi::Refused) { expect(_1.code).to eq 'no_person' }
    expect(Project.count).to eq 0
  end

  it 'names what is wrong per phase and per event, and makes nothing' do
    wrong = plan.merge(
      title_multiloc: { 'en' => ' ' },
      area_ids: [SecureRandom.uuid],
      phases: [{ title_multiloc: { 'en' => 'A debate' }, participation_method: 'debate', start_at: 'soon', colour: 'red' }],
      events: [{ title_multiloc: {}, date: '2027-02-30' }]
    )

    expect { push(wrong) }.to raise_error(AdminApi::Refused) do |error|
      expect(error.code).to eq 'invalid'
      expect(error.details).to eq(
        'title_multiloc' => [{ error: 'blank' }],
        'area_ids' => [{ error: 'invalid' }],
        'phases.0' => { base: [{ error: 'unknown_attribute', value: 'colour' }], participation_method: [{ error: 'inclusion' }], start_at: [{ error: 'invalid' }] },
        'events.0' => { title_multiloc: [{ error: 'blank' }], date: [{ error: 'invalid' }] }
      )
    end
    expect(Project.count).to eq 0
  end

  it 'refuses an area id that is not a uuid' do
    expect { push(plan.merge(area_ids: ['abc'])) }.to raise_error(AdminApi::Refused) { expect(_1.details).to eq('area_ids' => [{ error: 'invalid' }]) }
  end

  it 'refuses, and keeps nothing, when the account of the person no longer passes the validations of a user' do
    create(:user, email: 'ann@example.com')
    allow_any_instance_of(User).to receive(:save!).and_wrap_original do |original, *_args|
      original.receiver.errors.add(:locale, :inclusion)
      raise ActiveRecord::RecordInvalid, original.receiver
    end

    expect { push }.to raise_error(AdminApi::Refused) { expect(_1.details).to eq('user' => { locale: [{ error: :inclusion }] }) }
    expect(Project.count).to eq 0
  end

  it 'refuses a method whose feature the platform does not have' do
    SettingsService.new.deactivate_feature!('polls')

    expect { push(plan.merge(phases: [{ title_multiloc: { 'en' => 'Quick' }, participation_method: 'poll', start_at: '2027-03-01', end_at: '2027-03-10' }])) }
      .to raise_error(AdminApi::Refused) { expect(_1.details).to eq('phases.0' => { participation_method: [{ error: 'feature_not_active' }] }) }
  end

  it 'refuses phases that overlap, as the admin UI does, and keeps nothing' do
    overlap = plan.merge(phases: [
      { title_multiloc: { 'en' => 'One' }, participation_method: 'ideation', start_at: '2027-03-01', end_at: '2027-04-30' },
      { title_multiloc: { 'en' => 'Two' }, participation_method: 'information', start_at: '2027-04-15', end_at: '2027-05-15' }
    ])

    expect { push(overlap) }.to raise_error(AdminApi::Refused) do |error|
      expect(error.code).to eq 'invalid'
      expect(error.details.keys).to eq ['phases.1']
    end
    expect(Project.count).to eq 0
  end
end
