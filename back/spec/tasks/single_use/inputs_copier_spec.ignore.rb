# frozen_string_literal: true

require 'rails_helper'
require Rails.root.join('lib/tasks/single_use/services/inputs_copier')

describe Tasks::SingleUse::Services::InputsCopier do
  subject(:copier) do
    described_class.new(
      ideas: ideas,
      dest_phase: dest_phase,
      topic_map: topic_map,
      assignees: assignees,
      admin: admin,
      dry_run: dry_run
    )
  end

  let(:source_phase) { create(:phase, participation_method: 'ideation') }
  let(:ideas) { source_phase.ideas.published.where(idea_status: accepted) }
  let(:dest_phase) { create(:phase, participation_method: 'ideation') }
  let(:accepted) { create(:idea_status, :ideation, code: 'accepted') }
  let(:old_topic) { create(:input_topic, project: source_phase.project) }
  let(:target_topic) { create(:input_topic, project: dest_phase.project) }
  let(:assignee) { create(:project_moderator, projects: [dest_phase.project]) }
  let(:admin) { create(:admin) }
  let(:topic_map) { { old_topic.id => target_topic.id } }
  let(:assignees) { { target_topic.id => assignee.id } }
  let(:dry_run) { false }

  before { create(:idea_status_proposed) }

  def source_idea(**attributes)
    create(:idea, project: source_phase.project, phases: [source_phase], idea_status: accepted, input_topics: [old_topic], **attributes)
  end

  def copy_of(idea)
    IdeaRelation.find_by!(related_idea: idea).idea
  end

  # Image URLs are relative in tests, where the uploaders have no asset host; in production they are
  # absolute, which `remote_image_url` needs. The downloader resolves the host itself to guard
  # against SSRF, which WebMock cannot intercept, so that check is turned off here.
  def stub_image_downloads
    [IdeaImageUploader, TextImageUploader].each { |uploader| allow(uploader).to receive(:asset_host).and_return('https://cdn.example.org') }
    allow(CarrierWave::Downloader::Base).to receive(:new).and_wrap_original do |original, *args|
      original.call(*args).tap { |downloader| allow(downloader).to receive(:skip_ssrf_protection?).and_return(true) }
    end
    stub_request(:get, %r{\Ahttps://cdn\.example\.org/}).to_return(
      body: Rails.root.join('spec/fixtures/image1.jpg').read, headers: { 'Content-Type' => 'image/jpeg' }
    )
  end

  describe 'the copy' do
    let!(:idea) { source_idea(created_at: 1.year.ago, updated_at: 11.months.ago, published_at: 1.year.ago) }

    it 'copies only the inputs it is given' do
      create(:idea, project: source_phase.project, phases: [source_phase], input_topics: [old_topic])
      create(:idea, project: source_phase.project, phases: [source_phase], idea_status: accepted, publication_status: 'draft')

      copier.run

      expect(dest_phase.ideas.reload).to eq [copy_of(idea)]
      expect(copier.counts).to include(in_scope: 1, copied: 1)
    end

    it 'keeps the content, author, location and dates of the original' do
      copier.run

      expect(copy_of(idea)).to have_attributes(
        idea.reload.slice(:title_multiloc, :body_multiloc, :author_id, :location_point, :location_description, :published_at, :created_at, :updated_at)
      )
    end

    it 'gives the copy its target topic, the status and the person in charge of the topic' do
      copier.run

      copy = copy_of(idea)
      expect(copy.input_topics).to eq [target_topic]
      expect(copy).to have_attributes(idea_status: accepted, assignee: assignee, project: dest_phase.project)
      expect(copy.assigned_at).to be_present
    end

    it 'leaves the original as it is' do
      expect { copier.run }.not_to(change { idea.reload.attributes })
      expect(idea.input_topics).to eq [old_topic]
    end

    it 'makes the author follow the copy' do
      copier.run

      expect(copy_of(idea).followers.map(&:user)).to eq [idea.author]
    end

    it 'adds no answer to the form questions' do
      copier.run

      expect(copy_of(idea).custom_field_answers).to be_empty
    end

    it 'logs one created activity per copy, under the author of the original' do
      expect { copier.run }.to have_enqueued_job(LogActivityJob).exactly(:once)
        .with(instance_of(Idea), 'created', idea.author, instance_of(Integer), anything)
    end

    it 'copies nothing on a second run' do
      copier.run
      second = described_class.new(
        ideas: ideas, dest_phase: dest_phase, topic_map: topic_map, assignees: assignees, admin: admin, dry_run: false
      )

      expect { second.run }.not_to change(Idea, :count)
      expect(second.counts).to include(already_copied: 1)
    end
  end

  it 'does not make the author of an anonymous input follow the copy' do
    idea = source_idea(anonymous: true)

    copier.run

    expect(copy_of(idea).followers).to be_empty
  end

  it 'logs the created activity of an anonymous input under the admin' do
    source_idea(anonymous: true)

    expect { copier.run }.to have_enqueued_job(LogActivityJob)
      .with(instance_of(Idea), 'created', admin, instance_of(Integer), anything)
  end

  describe 'images' do
    let(:data_uri) { "data:image/jpeg;base64,#{Base64.strict_encode64(Rails.root.join('spec/fixtures/image0.jpg').binread)}" }
    let!(:idea) { source_idea(body_multiloc: { 'en' => %(<p>Hole</p><img src="#{data_uri}">) }) }

    before do
      stub_image_downloads
      create(:idea_image, idea: idea, ordering: 2)
      create(:idea_image, idea: idea, ordering: 1)
    end

    it 'copies the photos in their order' do
      copier.run

      expect(copy_of(idea).idea_images.map(&:ordering)).to eq [1, 2]
      expect(copier.counts).to include(images: 2)
    end

    it 'gives the copy its own description images, which still show once the original ones are gone' do
      copier.run
      copy = copy_of(idea)
      idea.text_images.destroy_all

      expect(copy.text_images.map(&:text_reference)).to eq [idea.body_multiloc['en'][/data-cl2-text-image-text-reference="([^"]+)"/, 1]]
      rendered = TextImageService.new.render_data_images_multiloc(copy.body_multiloc, field: :body_multiloc, imageable: copy)
      expect(rendered['en']).to include(%(src="#{copy.text_images.first.image.url}"))
    end

    it 'copies nothing of an input whose download fails, and goes on with the next one' do
      other = source_idea
      allow(IdeaImage).to receive(:create!).and_raise('download failed')

      copier.run.then do |run|
        expect(run.failures).to contain_exactly(a_string_including(idea.id, 'download failed'))
        expect(run.counts).to include(copied: 1, failed: 1)
      end

      expect(IdeaRelation.where(related_idea: idea)).not_to exist
      expect(dest_phase.ideas.reload).to eq [copy_of(other)]
    end
  end

  it 'copies the official feedback' do
    idea = source_idea
    feedback = create(:official_feedback, idea: idea, created_at: 6.months.ago, updated_at: 5.months.ago)

    copier.run

    copy = copy_of(idea)
    expect(copy.official_feedbacks.map { |f| f.attributes.slice(*described_class::FEEDBACK_ATTRIBUTES) })
      .to eq [feedback.reload.attributes.slice(*described_class::FEEDBACK_ATTRIBUTES)]
    expect(copy.official_feedbacks_count).to eq 1
  end

  describe 'comments' do
    let!(:idea) { source_idea }
    let!(:comment) { create(:comment, idea: idea, created_at: 1.year.ago, updated_at: 1.year.ago, body_updated_at: 11.months.ago) }
    let!(:reply) { create(:comment, idea: idea, parent: comment, created_at: 11.months.ago, updated_at: 11.months.ago) }
    let!(:anonymous_comment) { create(:comment, idea: idea, anonymous: true, created_at: 10.months.ago) }
    let!(:deleted_comment) { create(:comment, idea: idea, publication_status: 'deleted', created_at: 9.months.ago) }

    it 'copies the comments with their author, anonymity, body, status and dates' do
      copier.run

      copies = copy_of(idea).comments.index_by(&:created_at)
      expect(copies.size).to eq 4
      [comment, reply, anonymous_comment, deleted_comment].map(&:reload).each do |original|
        copied = copies.fetch(original.created_at)
        expect(copied.attributes.slice(*(described_class::COMMENT_ATTRIBUTES - ['author_hash'])))
          .to eq original.attributes.slice(*(described_class::COMMENT_ATTRIBUTES - ['author_hash']))
      end
    end

    it 'puts each reply under the copy of its parent' do
      copier.run

      copies = copy_of(idea).comments.index_by(&:created_at)
      expect(copies.fetch(reply.reload.created_at).parent).to eq copies.fetch(comment.reload.created_at)
      expect(copies.fetch(comment.created_at).children_count).to eq 1
    end

    it 'counts the published comments only, as on the original' do
      copier.run

      expect(copy_of(idea).comments_count).to eq 3
    end
  end

  it 'copies the internal comments with their threads' do
    idea = source_idea
    note = create(:internal_comment, idea: idea, created_at: 1.year.ago, updated_at: 1.year.ago)
    answer = create(:internal_comment, idea: idea, parent: note, created_at: 11.months.ago, updated_at: 11.months.ago)

    copier.run

    copies = copy_of(idea).internal_comments.index_by(&:created_at)
    [note, answer].map(&:reload).each do |original|
      expect(copies.fetch(original.created_at).attributes.slice(*described_class::INTERNAL_COMMENT_ATTRIBUTES))
        .to eq original.attributes.slice(*described_class::INTERNAL_COMMENT_ATTRIBUTES)
    end
    expect(copies.fetch(answer.created_at).parent).to eq copies.fetch(note.created_at)
    expect(copy_of(idea).internal_comments_count).to eq 2
  end

  describe 'the dry run' do
    let(:dry_run) { true }
    let!(:idea) { source_idea }

    before { create(:comment, idea: idea) }

    it 'writes nothing and counts what would be copied' do
      expect { copier.run }.not_to change(Idea, :count)
      expect(copier.counts).to include(to_copy: 1, comments: 1, followers: 1)
    end

    it 'tries the download of each photo without saving it' do
      stub_image_downloads
      create(:idea_image, idea: idea)
      stub_request(:get, %r{\Ahttps://cdn\.example\.org/}).to_return(status: 404)

      expect { copier.run }.not_to change(IdeaImage, :count)
      expect(copier.counts).to include(images: 1)
      expect(copier.warnings).to include(a_string_including(idea.id, 'cannot download IdeaImage'))
    end
  end

  describe 'the checks before copying' do
    def expect_nothing_copied
      expect { copier.run }.not_to change(Idea, :count)
    end

    it 'stops on an input without a topic' do
      source_idea(input_topics: [])

      expect_nothing_copied
      expect(copier.errors).to contain_exactly(a_string_including('has 0 topics'))
    end

    it 'stops on an input with two topics' do
      source_idea(input_topics: [old_topic, create(:input_topic, project: source_phase.project)])

      expect_nothing_copied
      expect(copier.errors).to contain_exactly(a_string_including('has 2 topics'))
    end

    it 'stops on an input whose topic is not mapped' do
      source_idea(input_topics: [create(:input_topic, project: source_phase.project)])

      expect_nothing_copied
      expect(copier.errors).to contain_exactly(a_string_including('not mapped'))
    end

    context 'when a target topic belongs to another project' do
      let(:target_topic) { create(:input_topic) }
      let(:assignee) { create(:admin) }

      it 'stops' do
        source_idea

        expect_nothing_copied
        expect(copier.errors).to contain_exactly(a_string_including('not in the destination project'))
      end
    end

    context 'when the assignee cannot moderate the destination project' do
      let(:assignee) { create(:user) }

      it 'stops' do
        source_idea

        expect_nothing_copied
        expect(copier.errors).to contain_exactly(a_string_including('cannot moderate'))
      end
    end

    context 'when the admin is not an admin' do
      let(:admin) { create(:user) }

      it 'stops' do
        source_idea

        expect_nothing_copied
        expect(copier.errors).to contain_exactly(a_string_including('not an admin'))
      end
    end

    it 'warns about attachments, which are not copied' do
      idea = source_idea
      create(:idea_file, idea: idea)

      copier.run

      expect(copier.warnings).to include(a_string_including('attachments', idea.id))
    end

    it 'warns about a description longer than the destination form accepts' do
      form = create(:custom_form, :with_default_fields, participation_context: dest_phase.project)
      form.custom_fields.find_by!(code: 'body_multiloc').update!(max_characters: 10)
      long = source_idea(body_multiloc: { 'en' => '<p>Longer than ten characters</p>' })
      short = source_idea(body_multiloc: { 'en' => '<p><b>Short</b></p>' })

      copier.run

      expect(copier.warnings).to include(a_string_including(long.id, 'the form accepts 10'))
      expect(copier.warnings).not_to include(a_string_including(short.id))
    end

    it 'copies an input without a description' do
      idea = source_idea
      idea.update_columns(body_multiloc: nil)

      copier.run

      expect(copier.errors + copier.failures).to be_empty
      expect(copy_of(idea).body_multiloc).to be_nil
    end
  end
end
