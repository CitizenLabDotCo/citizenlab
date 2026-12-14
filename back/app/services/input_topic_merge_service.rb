# frozen_string_literal: true

# Merges one project tag into another of the same project: the taggings move to
# the tag kept, each keeping who set it, and the merged tag is deleted.
class InputTopicMergeService
  class MergeError < StandardError
    attr_reader :code

    def initialize(code)
      @code = code
      super(code.to_s)
    end
  end

  def initialize(user: nil)
    @user = user
  end

  # Returns the number of taggings moved onto `into`.
  def merge!(topic, into:)
    check!(topic, into)

    moved = ActiveRecord::Base.transaction do
      count = topic.ideas_input_topics.to_a.count { |tagging| move!(tagging, into) }
      repoint_group_rules!(topic, into)
      SideFxInputTopicService.new.before_destroy(topic.reload, @user)
      topic.destroy!
      count
    end

    SideFxInputTopicService.new.after_destroy(topic, @user)
    SideFxInputTopicService.new.after_update(into, @user)
    moved
  end

  private

  # A tag with children would leave them without a parent, or take them along
  # to a different place in the tree: a person moves them first.
  def check!(topic, into)
    raise MergeError, :same_tag if topic.id == into.id
    raise MergeError, :other_project if topic.project_id != into.project_id
    raise MergeError, :has_children if topic.children.exists?
  end

  # Smart group rules on the tags people took part in name tags by id. The
  # merged tag's id would make the rule invalid.
  def repoint_group_rules!(topic, into)
    Group.where(membership_type: 'rules').where('rules::text LIKE ?', "%#{topic.id}%").find_each do |group|
      rules = group.rules.map do |rule|
        next rule if rule['ruleType'] != 'participated_in_topic'

        ids = Array(rule['value']).map { |id| id == topic.id ? into.id : id }.uniq
        rule.merge('value' => rule['value'].is_a?(Array) ? ids : ids.first)
      end
      group.update_column(:rules, rules)
    end
  end

  # When the input has the kept tag already, a tagging set by a person wins
  # over one made by AI. Returns whether the tagging moved.
  def move!(tagging, into)
    existing = IdeasInputTopic.find_by(idea_id: tagging.idea_id, input_topic: into)

    if existing
      existing.update!(auto_tagging_method: nil, source: tagging.source) if existing.auto? && !tagging.auto?
      tagging.destroy!
      false
    else
      tagging.update!(input_topic: into)
      true
    end
  end
end
