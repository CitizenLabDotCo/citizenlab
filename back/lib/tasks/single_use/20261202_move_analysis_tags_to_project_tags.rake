# frozen_string_literal: true

# Copies the tags managers made in the AI analysis screen (custom and NLP topic
# tags) onto internal project tags, with their taggings, so they show in the
# input manager. The analyses keep their tags. See Analysis::ProjectTagMover.
#
# Survey question analyses: tags of the same name are merged into one project
# tag, whichever question they came from (Analysis::ProjectTagMover#project_tag_name).
# A tag whose name is taken by a public project tag goes onto an internal
# "<name> (AI analysis)" tag instead (Analysis::InternalTagFinder#find_or_create).
#
#     rake single_use:move_analysis_tags_to_project_tags                     # dry run, all tenants
#     rake 'single_use:move_analysis_tags_to_project_tags[execute,foo.com]'  # move, one tenant
#     rake 'single_use:move_analysis_tags_to_project_tags[execute]'          # move, all tenants
namespace :single_use do
  desc "Copy AI analysis tags onto internal project tags. Dry run unless passed 'execute'."
  task :move_analysis_tags_to_project_tags, %i[execute host] => [:environment] do |_t, args|
    kept_separate = []

    summary = lambda do |_script|
      # rubocop:disable Rails/Output
      puts '   Survey question analyses: tags of the same name are merged into one project tag.'
      puts "   Kept separate from a public tag (internal \"<name> (AI analysis)\" tags, check these): #{kept_separate.size}"
      kept_separate.each { |tag| puts "     #{tag}" }
      # rubocop:enable Rails/Output
    end

    TenantScript.run(
      'move_analysis_tags_to_project_tags',
      args: args,
      description: 'copying AI analysis tags onto internal project tags',
      summary: summary
    ) do |tenant, script|
      mover = Analysis::ProjectTagMover.new(dry_run: script.dry_run?)
      projects = Project.where(id: Analysis::Analysis.select(:project_id))
        .or(Project.where(id: Phase.where(id: Analysis::Analysis.select(:phase_id)).select(:project_id)))

      projects.find_each do |project|
        report = mover.move_project!(project)
        context = { tenant: tenant.host, project_id: project.id, project_slug: project.slug }

        report[:tags_created].each { |name| script.reporter.add_create('InputTopic', { name: name, internal: true }, context: context) }
        script.reporter.add_change(nil, report, context: context)
        report[:tags_kept_separate_from_public].each { |name| kept_separate << "#{tenant.host} #{project.slug}: #{name}" }

        puts "#{tenant.host} #{project.slug}: #{report.except(:project_id, :project_slug)}" # rubocop:disable Rails/Output
      end
    end
  end
end
