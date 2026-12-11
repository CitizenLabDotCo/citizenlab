# frozen_string_literal: true

# == Schema Information
#
# Table name: ideas
#
#  id                              :uuid             not null, primary key
#  title_multiloc                  :jsonb
#  body_multiloc                   :jsonb
#  publication_status              :string
#  published_at                    :datetime
#  project_id                      :uuid
#  author_id                       :uuid
#  created_at                      :datetime         not null
#  updated_at                      :datetime         not null
#  likes_count                     :integer          default(0), not null
#  dislikes_count                  :integer          default(0), not null
#  location_point                  :geography        point, 4326
#  location_description            :string
#  comments_count                  :integer          default(0), not null
#  idea_status_id                  :uuid
#  slug                            :string
#  budget                          :integer
#  baskets_count                   :integer          default(0), not null
#  official_feedbacks_count        :integer          default(0), not null
#  assignee_id                     :uuid
#  assigned_at                     :datetime
#  proposed_budget                 :integer
#  creation_phase_id               :uuid
#  author_hash                     :string
#  anonymous                       :boolean          default(FALSE), not null
#  internal_comments_count         :integer          default(0), not null
#  votes_count                     :integer          default(0), not null
#  followers_count                 :integer          default(0), not null
#  submitted_at                    :datetime
#  manual_votes_amount             :integer
#  manual_votes_last_updated_by_id :uuid
#  manual_votes_last_updated_at    :datetime
#  neutral_reactions_count         :integer          default(0), not null
#  weglot_data                     :jsonb            not null
#  channel                         :string           default("online"), not null
#  edited_by_manager_at            :datetime
#  deleted_at                      :datetime
#  deleted_by_id                   :uuid
#  sentiment                       :string
#  language                        :string
#  controversial                   :boolean
#
# Indexes
#
#  index_ideas_on_author_hash                      (author_hash)
#  index_ideas_on_author_id                        (author_id)
#  index_ideas_on_body_multiloc                    (body_multiloc) USING gin
#  index_ideas_on_creation_phase_id                (creation_phase_id)
#  index_ideas_on_deleted_by_id                    (deleted_by_id)
#  index_ideas_on_idea_status_id                   (idea_status_id)
#  index_ideas_on_location_point                   (location_point) USING gist
#  index_ideas_on_manual_votes_last_updated_by_id  (manual_votes_last_updated_by_id)
#  index_ideas_on_project_id                       (project_id)
#  index_ideas_on_slug                             (slug) UNIQUE
#  index_ideas_on_title_multiloc                   (title_multiloc) USING gin
#  index_ideas_search                              (((to_tsvector('simple'::regconfig, COALESCE((title_multiloc)::text, ''::text)) || to_tsvector('simple'::regconfig, COALESCE((body_multiloc)::text, ''::text))))) USING gin
#
# Foreign Keys
#
#  fk_rails_...  (assignee_id => users.id)
#  fk_rails_...  (author_id => users.id)
#  fk_rails_...  (creation_phase_id => phases.id)
#  fk_rails_...  (deleted_by_id => users.id) ON DELETE => nullify
#  fk_rails_...  (idea_status_id => idea_statuses.id)
#  fk_rails_...  (manual_votes_last_updated_by_id => users.id)
#  fk_rails_...  (project_id => projects.id)
#
class Idea < ApplicationRecord
  include PgSearch::Model
  include PlainTextMultiloc
  include GeoJsonHelpers
  include AnonymousParticipation
  include Files::FileAttachable
  include ClaimableParticipation
  include LocationTrackableParticipation
  include DeviceTrackableParticipation
  include Answerable
  extend OrderAsSpecified

  PUBLICATION_STATUSES = %w[draft submitted published].freeze
  SUBMISSION_STATUSES = %w[submitted published].freeze

  # How an input reached the platform. `spreadsheet` is an Excel or CSV import.
  CHANNELS = %w[online paper spreadsheet email whatsapp sms audio phone].freeze

  # What Auto-tag finds out about an input, for managers only (see
  # Analysis::InputAttributeWriter).
  SENTIMENTS = %w[positive negative neutral].freeze

  # `SanitizationService` features allowed in the body, shared with anything that re-sanitizes a
  # stored body (e.g. machine translations). The idea editor offers no button, but many stored ideas
  # written by admins hold one.
  BODY_SANITIZE_FEATURES = %i[title alignment list decoration link button image video].freeze

  # Who sets the tags the form assigns: 'resident' or 'manager' (see
  # IdeasInputTopic#source). Not stored.
  attr_accessor :tagging_source

  attr_accessor :request # Non persisted attribute to store request to be used by EveryoneTrackingService

  slug from: proc { |idea| idea&.participation_method_on_creation&.generate_slug(idea) }

  # Days an input deleted by a manager waits in the bin, where managers can
  # restore it, before it is deleted for good.
  BIN_DAYS = 30

  # Inputs in the bin are gone for everyone and everything, except the bin
  # itself and the paths that delete them for good: see `with_deleted`.
  default_scope { where(deleted_at: nil) }

  belongs_to :author, class_name: 'User', optional: true
  belongs_to :project, touch: true
  belongs_to :creation_phase, class_name: 'Phase', optional: true
  belongs_to :idea_status, optional: true
  belongs_to :deleted_by, class_name: 'User', optional: true

  # The counts leave out the inputs in the bin. Moving one in or out changes the
  # column name, which makes counter_culture move it between the counts.
  counter_culture(
    :idea_status,
    column_name: proc { |idea| idea.deleted_at ? nil : 'ideas_count' },
    column_names: { ['ideas.deleted_at IS NULL'] => 'ideas_count' },
    touch: true
  )
  counter_culture(
    :project,
    column_name: proc { |idea| idea.publication_status == 'published' && !idea.deleted_at ? 'ideas_count' : nil },
    column_names: {
      ['ideas.publication_status = ? AND ideas.deleted_at IS NULL', 'published'] => 'ideas_count'
    },
    touch: true
  )

  # The comments of an input in the bin leave the project count with it.
  counter_culture(
    :project,
    column_name: proc { |idea| idea.deleted_at ? nil : 'comments_count' },
    delta_magnitude: proc { |idea| idea.comments_count }
  )

  self.ignored_columns += %w[custom_field_values] # backup only; the answers are the source of truth

  has_many_text_images from: :body_multiloc

  before_validation :sanitize_body_multiloc, if: :body_multiloc
  plain_text_multiloc :title_multiloc, prepend: true

  # Must appear before before_destroy
  after_update :fix_comments_count_on_projects
  after_update :rehash_participation_devices, if: :saved_change_to_project_id?

  belongs_to :assignee, class_name: 'User', optional: true
  belongs_to :manual_votes_last_updated_by, class_name: 'User', optional: true

  has_many :activities, as: :item

  has_many :comments, dependent: :destroy
  has_many :internal_comments, dependent: :destroy

  has_many :reactions, as: :reactable, dependent: :destroy
  has_many :likes, -> { where(mode: 'up') }, as: :reactable, class_name: 'Reaction', inverse_of: :reactable
  has_many :dislikes, -> { where(mode: 'down') }, as: :reactable, class_name: 'Reaction', inverse_of: :reactable
  has_one :user_reaction, ->(user_id) { where(user_id: user_id) }, as: :reactable, class_name: 'Reaction', inverse_of: :reactable

  has_many :spam_reports, as: :spam_reportable, class_name: 'SpamReport', dependent: :destroy

  before_destroy :remove_notifications # Must occur before has_many :notifications (see https://github.com/rails/rails/issues/5205)
  has_many :notifications, dependent: :nullify

  has_many :ideas_input_topics, dependent: :destroy
  has_many :input_topics, -> { order(:lft) }, through: :ideas_input_topics
  has_many :ideas_phases, dependent: :destroy
  has_many :phases, through: :ideas_phases, after_add: :update_phase_counts, after_remove: :update_phase_counts
  has_many :baskets_ideas, dependent: :destroy
  has_many :baskets, through: :baskets_ideas
  has_many :followers, as: :followable, dependent: :destroy
  has_many :official_feedbacks, dependent: :destroy

  has_many :cosponsorships, dependent: :destroy
  has_many :cosponsors, through: :cosponsorships, source: :user

  has_many :idea_images, -> { order(:ordering) }, dependent: :destroy, inverse_of: :idea
  has_many :idea_files, -> { order(:ordering) }, dependent: :destroy, inverse_of: :idea
  has_one :idea_trending_info
  has_many :embeddings_similarities, as: :embeddable, dependent: :destroy
  has_many :authoring_assistance_responses, dependent: :destroy

  has_many :idea_relations, dependent: :destroy
  has_many :related_ideas, through: :idea_relations

  has_many :idea_exposures, dependent: :destroy
  has_one :idea_source, dependent: :destroy
  has_one :wise_voice_flag, as: :flaggable, class_name: 'WiseVoiceFlag', dependent: :destroy
  # The database deletes the check with its input.
  has_one :spam_check, class_name: 'IdeaSpamCheck', dependent: nil

  accepts_nested_attributes_for :text_images, :idea_images, :idea_files

  with_options unless: :draft? do |post|
    post.before_validation :strip_title
    post.after_validation :set_submitted_at, if: ->(record) { record.submitted_or_published? && record.publication_status_changed? }
    post.after_validation :set_published_at, if: ->(record) { record.published? && record.publication_status_changed? }
    post.after_validation :set_assigned_at, if: ->(record) { record.assignee_id && record.assignee_id_changed? }
  end

  validates :publication_status, presence: true, inclusion: { in: PUBLICATION_STATUSES }
  validates :channel, inclusion: { in: CHANNELS }
  validates :sentiment, inclusion: { in: SENTIMENTS }, allow_nil: true
  validates :language, format: { with: /\A[a-z]{2}\z/ }, allow_nil: true

  validates :title_multiloc, presence: true, multiloc: { presence: true }, if: :title_multiloc_required?
  validates :body_multiloc, multiloc: { presence: false, html: true }
  validates :proposed_budget, numericality: { greater_than_or_equal_to: 0, if: :proposed_budget }

  validate :validate_creation_phase
  validate :not_published_in_non_public_status
  validates :manual_votes_amount, numericality: { only_integer: true, greater_than_or_equal_to: 0, allow_nil: true }

  with_options unless: :draft? do
    validates :idea_status, presence: true
    validates :project, presence: true
    before_validation :assign_defaults
  end

  pg_search_scope :search_by_all,
    against: %i[title_multiloc body_multiloc slug],
    associated_against: { custom_field_answers: %i[value] },
    using: { tsearch: { prefix: true } }

  pg_search_scope :restricted_search,
    against: %i[title_multiloc body_multiloc slug],
    using: { tsearch: { prefix: true } }

  pg_search_scope :search_any_word,
    against: %i[title_multiloc body_multiloc],
    using: { tsearch: { any_word: true } }

  # Note from: https://github.com/Casecommons/pg_search
  # > Searching through associations
  # > It is possible to search columns on associated models. Note that if you do this,
  # > it will be impossible to speed up searches with database indexes. However, it
  # > is supported as a quick way to try out cross-model searching.

  # Only the taggings in `taggings` count, such as the ones the user may see.
  # Lambdas: a proc would spread an array of topics over its optional arguments.
  scope :with_some_input_topics, (lambda do |input_topics, taggings = IdeasInputTopic.all|
    where(id: taggings.where(input_topic: input_topics).select(:idea_id))
  end)

  # Same as with_some_input_topics, but also includes ideas assigned to child topics.
  # Only the tags in `within` and the taggings in `taggings` count, such as the
  # ones the user may see.
  scope :with_some_input_topics_and_children, (lambda do |input_topics, within = InputTopic.all, taggings = IdeasInputTopic.all|
    input_topics = Array(input_topics)
    input_topic_ids = within.where(id: input_topics).or(
      within.where(parent_id: input_topics)
    ).pluck(:id)
    where(id: taggings.where(input_topic_id: input_topic_ids).select(:idea_id))
  end)

  scope :with_deleted, -> { unscope(where: :deleted_at) }
  scope :deleted, -> { with_deleted.where.not(deleted_at: nil) }
  scope :bin_expired, -> { deleted.where(deleted_at: ..BIN_DAYS.days.ago) }

  scope :in_phase, (proc do |phase_id|
    joins(:ideas_phases)
      .where(ideas_phases: { phase_id: phase_id })
  end)

  scope :with_project_publication_status, lambda { |status|
    where(project: Project.where(admin_publication: AdminPublication.with_status(status)))
  }

  scope :order_new, ->(direction = :desc) { order(published_at: direction) }
  scope :order_random, lambda { |user|
    hash_part_for_today_and_user = Time.zone.today.to_s + user&.id.to_s
    order(Arel.sql("md5(concat(#{table_name}.id, '#{hash_part_for_today_and_user}'))"))
  }
  scope :order_author_name, lambda { |direction = :desc|
    includes(:author).order('users.first_name' => direction, 'users.last_name' => direction)
  }

  scope :order_title, lambda { |locale, direction = :asc|
    title = Arel::Nodes::InfixOperation.new('->>', arel_table[:title_multiloc], Arel::Nodes.build_quoted(locale))
    order(Arel::Nodes::NamedFunction.new('LOWER', [title]).public_send(direction).nulls_last, :id)
  }

  scope :order_popular, ->(direction = :desc) { order(Arel.sql("(likes_count - dislikes_count) #{direction}, ideas.id")) }
  # based on https://medium.com/hacking-and-gonzo/how-hacker-news-ranking-algorithm-works-1d9b0cf2c08d

  scope :order_status, lambda { |direction = :desc|
    joins(:idea_status)
      .order("idea_statuses.ordering #{direction}, ideas.id")
  }

  # Participant-facing ordering by status asc with tie-breaker on published_at desc, then id asc.
  # The ordering is read through a subquery rather than `joins(:idea_status)`: an order that
  # references a joined table makes the index action's `includes` switch from preload to a single
  # eager_load join, which takes seconds on a page of inputs.
  scope :order_status_priority, lambda {
    order(Arel.sql(<<~SQL.squish))
      (SELECT ordering FROM idea_statuses WHERE idea_statuses.id = ideas.idea_status_id) ASC,
      ideas.published_at DESC NULLS LAST,
      ideas.id
    SQL
  }

  scope :activity_after, lambda { |time_ago|
    ideas = left_joins(:comments, :reactions)
      .where('ideas.updated_at >= ? OR comments.updated_at >= ? OR reactions.created_at >= ?', time_ago, time_ago, time_ago)
    where(id: ideas)
  }

  scope :feedback_needed, lambda {
    scope = joins(:idea_status)
    scope.where(idea_statuses: { code: 'proposed' })
      .where('ideas.id NOT IN (SELECT DISTINCT(idea_id) FROM official_feedbacks)')
      .or(scope.where(idea_statuses: { code: 'threshold_reached' }))
  }

  scope :publicly_visible, lambda {
    where_pmethod(&:supports_public_visibility?)
  }

  # Filter out empty content when switching participation methods (e.g. from survey to ideation)
  scope :with_content, lambda {
    where("ideas.title_multiloc <> '{}'::jsonb OR ideas.body_multiloc <> '{}'::jsonb")
  }

  scope :transitive, lambda { |transitive = true|
    transitive ? where(creation_phase: nil) : where.not(creation_phase: nil)
  }

  scope :native_survey, -> { where(creation_phase: Phase.where(participation_method: 'native_survey')) } # TODO: Delete
  scope :draft_surveys, lambda { # TODO: Delete
    native_survey.where(publication_status: 'draft')
  }

  # Equivalent to pmethod.supports_survey_form?
  scope :supports_survey, -> { where(creation_phase: Phase.where(participation_method: %w[native_survey community_monitor_survey])) }
  scope :supports_proposal, -> { where(creation_phase: Phase.where(participation_method: %w[proposals])) }
  scope :supports_idea, -> { where(creation_phase: nil) }
  scope :excluding_admin_and_moderator_authors, lambda {
    StatisticsRoleExclusion.new.exclude_admin_and_moderator_records(all, :author_id)
  }

  # Filters out all the ideas for which the ParticipationMethod responds truety
  # to the given block. The block receives the ParticipationMethod object as an
  # argument
  def self.where_pmethod(&)
    all_pmethods = ParticipationMethod::Base.all_methods.map { |m| m.new(nil) }
    truety_pmethods = all_pmethods.select(&)
    truety_method_strs = truety_pmethods.map { |pmethod| pmethod.class.method_str }
    result = where(creation_phase: Phase.where(participation_method: truety_method_strs))
    if truety_pmethods.find(&:transitive?)
      result.or(where(creation_phase: nil))
    else
      result
    end
  end

  scope :with_status_code, lambda { |code|
    joins(:idea_status).where(idea_statuses: { code: code })
  }

  # Is the performance of this code okay? We currently have no other data source for status changes
  scope :with_status_transitioned_after, lambda { |time|
    idea_ids = Activity.where(item_type: 'Idea', action: 'changed_status', created_at: time..).pluck(:item_id)
    where(id: idea_ids)
  }

  scope :with_bounding_box, (proc do |coordinates|
    x1, y1, x2, y2 = JSON.parse(coordinates)
    where('ST_Intersects(ST_MakeEnvelope(?, ?, ?, ?), location_point)', x1, y1, x2, y2)
  end)

  scope :draft, -> { where(publication_status: 'draft') }
  scope :published, -> { where publication_status: 'published' }
  scope :submitted_or_published, -> { where publication_status: SUBMISSION_STATUSES }

  scope :published_after, lambda { |date_time| # eg 2.days.ago
    where(publication_status: 'published', published_at: date_time..)
  }

  def just_submitted?
    # It would be better to foresee separate endpoints for submission,
    # rather than relying on Rails dirty to detect publication.
    from, to = publication_status_previous_change
    SUBMISSION_STATUSES.exclude?(from) && SUBMISSION_STATUSES.include?(to)
  end

  def just_published?
    # It would be better to foresee separate endpoints for publication,
    # rather than relying on Rails dirty to detect publication.
    from, to = publication_status_previous_change
    from != 'published' && to == 'published'
  end

  def will_be_submitted?
    from, to = publication_status_change
    from != 'submitted' && to == 'submitted'
  end

  def will_be_published?
    # It would be better to foresee separate endpoints for publication,
    # rather than relying on Rails dirty to detect publication.
    from, to = publication_status_change
    from != 'published' && to == 'published'
  end

  def consultation_context
    creation_phase || project
  end

  def creation_phase_with_fallback
    # This method could be used for migrating existing data when
    # we would want to set the creation_phase for all existing
    # ideation inputs.
    creation_phase || phases.first || project.phases.where(participation_method: 'ideation').first || project.phases.first
  end

  def active_phase
    [*phases, creation_phase].compact.uniq.find(&:active?)
  end

  def custom_form
    consultation_context.custom_form || CustomForm.new(participation_context: consultation_context)
  end

  def input_term
    if participation_method_on_creation.transitive?
      transitive_input_term
    else
      creation_phase.input_term
    end
  end

  def participation_method_on_creation
    consultation_context.pmethod
  end

  def assign_defaults
    participation_method_on_creation.assign_defaults self
  end

  def total_votes(phase)
    Factory.instance.voting_method_for(phase).votes_for_idea(self) + (manual_votes_amount || 0)
  end

  def set_manual_votes(amount, user)
    return if amount == manual_votes_amount

    self.manual_votes_amount = amount
    self.manual_votes_last_updated_by = user if user
    self.manual_votes_last_updated_at = Time.now
  end

  def expires_at
    return if !published? || !creation_phase&.expire_days_limit

    published_at + creation_phase.expire_days_limit.days
  end

  def voting_expired?
    expires_at.present? && expires_at < Time.zone.now
  end

  def draft?
    publication_status == 'draft'
  end

  def submitted_or_published?
    SUBMISSION_STATUSES.include? publication_status
  end

  def published?
    publication_status == 'published'
  end

  def deleted?
    deleted_at.present?
  end

  # Survey responses, ideas and proposals go to the bin. An input in a voting
  # phase doesn't: the votes and baskets that refer to it would keep counting.
  # Drafts and the inputs of other methods are deleted at once.
  def binnable?
    pmethod = participation_method_on_creation
    return true if pmethod.instance_of?(ParticipationMethod::NativeSurvey)
    return false if !submitted_or_published? || phases.any? { |phase| phase.participation_method == 'voting' }

    pmethod.instance_of?(ParticipationMethod::Ideation) || pmethod.instance_of?(ParticipationMethod::Proposals)
  end

  def restorable_until
    deleted_at && (deleted_at + BIN_DAYS.days)
  end

  # Skips validation: an old response need not pass today's form to be moved.
  def move_to_bin!(user)
    change_bin_state!(deleted_at: Time.zone.now, deleted_by: user)
  end

  def restore!
    change_bin_state!(deleted_at: nil, deleted_by: nil)
  end

  def score
    likes_count - dislikes_count
  end

  def author_name
    @author_name ||= author&.full_name
  end

  private

  def title_multiloc_required?
    !draft? && participation_method_on_creation.built_in_title_required?
  end

  def sanitize_body_multiloc
    self.body_multiloc = SanitizationService.new.sanitize_body_multiloc(body_multiloc, BODY_SANITIZE_FEATURES)
  end

  # The phase counts are kept on ideas_phases, which the move doesn't touch.
  def change_bin_state!(attributes)
    transaction do
      assign_attributes(attributes)
      save!(validate: false)
      Phase.update_counters(phase_ids, ideas_count: deleted? ? -1 : 1) if phase_ids.any?
    end
  end

  def rehash_participation_devices
    ParticipationDevice.rehash_for_moved_idea(self)
    # The rehash writes to the database directly, so a loaded device is stale.
    association(:participation_device).reset
  end

  def fix_comments_count_on_projects
    return unless project_id_previously_changed?

    Comment.counter_culture_fix_counts only: [%i[idea project]]
  end

  def update_phase_counts(_)
    IdeasPhase.counter_culture_fix_counts only: %i[phase]
    phases.select { |p| p.participation_method == 'voting' }.each do |phase|
      # NOTE: this does not get called when removing a phase - but phase counts are not actually used
      Basket.update_counts(phase)
    end
  end

  def validate_creation_phase
    return unless creation_phase

    if creation_phase.project_id != project_id
      errors.add(
        :creation_phase,
        :invalid_project,
        message: 'The creation phase must be a phase of the input\'s project'
      )
      return
    end

    if participation_method_on_creation.transitive?
      errors.add(
        :creation_phase,
        :invalid_participation_method,
        message: 'The creation phase cannot be set for transitive participation methods'
      )
    end
  end

  def not_published_in_non_public_status
    return if !published?
    return if !idea_status || idea_status.public_post?

    errors.add(
      :publication_status,
      :invalid_status,
      message: 'Inputs can only be published in public statuses'
    )
  end

  def transitive_input_term
    current_phase_input_term || last_past_phase_input_term || first_future_phase_input_term || Phase::FALLBACK_INPUT_TERM
  end

  def current_phase_input_term
    current_phase = TimelineService.new.current_phase project
    current_phase.input_term if current_phase&.pmethod&.supports_input_term?
  end

  def last_past_phase_input_term
    past_phases = TimelineService.new.past_phases(project).select { |phase| phase_ids.include? phase.id }
    past_phases_with_input_term = past_phases.select do |phase|
      phase.pmethod.supports_input_term?
    end
    past_phases_with_input_term.last&.input_term
  end

  def first_future_phase_input_term
    future_phases = TimelineService.new.future_phases(project).select { |phase| phase_ids.include? phase.id }
    future_phases_with_input_term = future_phases.select do |phase|
      phase.pmethod.supports_input_term?
    end
    future_phases_with_input_term.first&.input_term
  end

  def strip_title
    return unless title_multiloc&.any?

    title_multiloc.each do |key, value|
      title_multiloc[key] = value.strip
    end
  end

  def set_submitted_at
    self.submitted_at ||= Time.zone.now
  end

  def set_published_at
    self.published_at ||= Time.zone.now
  end

  def set_assigned_at
    self.assigned_at ||= Time.zone.now
  end

  def remove_notifications
    notifications.each do |notification|
      unless notification.update idea: nil
        notification.destroy!
      end
    end
  end
end

Idea.include(SmartGroups::Concerns::ValueReferenceable)
Idea.include(FlagInappropriateContent::Concerns::Flaggable)
Idea.include(Moderation::Concerns::Moderatable)
Idea.include(MachineTranslations::Concerns::Translatable)
Idea.include(IdeaAssignment::Extensions::Idea)
Idea.include(Analysis::Patches::Idea)
Idea.include(BulkImportIdeas::Patches::Idea)
