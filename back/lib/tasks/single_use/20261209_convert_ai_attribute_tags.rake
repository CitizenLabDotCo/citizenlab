# frozen_string_literal: true

# Auto-tag in the input manager used to put the results of its sentiment,
# language and controversial methods on internal project tags ("sentiment +",
# "nl", "Controversial"). They are input attributes now (sentiment, language,
# controversial). This fills the attributes from those taggings, where still
# empty, removes the taggings, and deletes the tags left without taggings.
# Tags a person also used keep those taggings. See Analysis::InputAttributeWriter.
#
#     rake single_use:convert_ai_attribute_tags                     # dry run, all tenants
#     rake 'single_use:convert_ai_attribute_tags[execute,foo.com]'  # convert, one tenant
namespace :single_use do
  desc "Turn Auto-tag's sentiment, language and controversial tags into input attributes. Dry run unless passed 'execute'."
  task :convert_ai_attribute_tags, %i[execute host] => [:environment] do |_t, args|
    TenantScript.run('convert_ai_attribute_tags', args: args, description: 'turning sentiment, language and controversial tags into input attributes') do |tenant, script|
      methods = Analysis::InputAttributeWriter::METHODS
      taggings = IdeasInputTopic.where(auto_tagging_method: methods).includes(:input_topic, :idea)
      topics = taggings.map(&:input_topic).uniq

      taggings.group_by(&:auto_tagging_method).each do |method, method_taggings|
        method_taggings.each do |tagging|
          title = tagging.input_topic.title_multiloc.values.first.to_s.strip
          value = case method
          when 'sentiment' then Analysis::InputAttributeWriter::SENTIMENTS_BY_TAG_NAME[title]
          when 'language' then title if title.match?(/\A[a-z]{2}\z/)
          when 'controversial' then true
          end
          next if value.nil? || !tagging.idea[method].nil?

          script.reporter.add_change(nil, value, context: { tenant: tenant.host, idea_id: tagging.idea_id, attribute: method })
          tagging.idea.update_columns(method => value) if script.execute?
        end
      end

      script.reporter.add_change(taggings.size, 0, context: { tenant: tenant.host, taggings_removed: taggings.size })
      IdeasInputTopic.where(id: taggings.map(&:id)).delete_all if script.execute?

      topics.each do |topic|
        left = topic.ideas_input_topics.where.not(id: taggings.map(&:id))
        next if !topic.internal || topic.children.exists? || left.exists?

        script.reporter.add_delete('InputTopic', topic.id, context: { tenant: tenant.host, project_slug: topic.project.slug, tag: topic.title_multiloc.values.first })
        if script.execute?
          topic.reload.destroy!
          SideFxInputTopicService.new.after_destroy(topic, nil)
        end
      end
    end
  end
end
