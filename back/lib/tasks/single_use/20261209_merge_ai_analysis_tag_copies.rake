# frozen_string_literal: true

# An earlier version of Analysis::ProjectTagMover put AI analysis tags whose
# name a public tag had onto a separate internal "<name> (AI analysis)" tag.
# The mover now reuses the tag of the same name instead. This merges each such
# copy into the project's top-level tag of the base name (InputTopicMergeService):
# the taggings move, keeping who set them, and the copy is deleted. A copy with
# no tag of the base name, or with child tags, is left and listed.
#
#     rake single_use:merge_ai_analysis_tag_copies                     # dry run, all tenants
#     rake 'single_use:merge_ai_analysis_tag_copies[execute,foo.com]'  # merge, one tenant
#     rake 'single_use:merge_ai_analysis_tag_copies[execute]'          # merge, all tenants
namespace :single_use do
  desc "Merge \"<name> (AI analysis)\" tags into the tag of the base name. Dry run unless passed 'execute'."
  task :merge_ai_analysis_tag_copies, %i[execute host] => [:environment] do |_t, args|
    suffix = ' (AI analysis)'
    left = []

    summary = lambda do |_script|
      # rubocop:disable Rails/Output
      puts "   Left as they are (no tag of the base name, or child tags): #{left.size}"
      left.each { |copy| puts "     #{copy}" }
      # rubocop:enable Rails/Output
    end

    TenantScript.run('merge_ai_analysis_tag_copies', args: args, description: 'merging "(AI analysis)" tag copies', summary: summary) do |tenant, script|
      InputTopic.where(internal: true).find_each do |copy|
        title = copy.title_multiloc.values.find { |value| value.to_s.end_with?(suffix) }
        next if !title

        base_name = title.delete_suffix(suffix).strip
        base = copy.project.input_topics.roots.where.not(id: copy.id).find do |topic|
          topic.title_multiloc.values.any? { |value| value.to_s.strip.casecmp?(base_name) }
        end
        context = { tenant: tenant.host, project_slug: copy.project.slug, tag: title, taggings: copy.ideas_input_topics.count }

        if !base || copy.children.exists?
          left << "#{tenant.host} #{copy.project.slug}: #{title}"
          next
        end

        script.reporter.add_delete('InputTopic', copy.id, context: context.merge(merged_into: base.id))
        InputTopicMergeService.new.merge!(copy, into: base) if script.execute?
      end
    end
  end
end
