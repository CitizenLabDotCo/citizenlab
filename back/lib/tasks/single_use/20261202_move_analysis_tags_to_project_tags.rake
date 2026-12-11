# frozen_string_literal: true

# Copies the tags managers made in the AI analysis screen (custom and NLP topic
# tags) onto project tags, with their taggings, so they show in the input
# manager. The analyses keep their tags. See Analysis::ProjectTagMover.
#
# A project tag of the same name is reused, whether residents see it or not;
# otherwise an internal tag is made. The copied taggings count as made by AI,
# so residents never see them. Reused tags that residents see are listed as
# clashes, for a person to check the match.
#
# Prints, per project: tags created and reused, clashes, taggings added and
# the analysis tags it skipped. The JSON report has the same.
#
#     rake single_use:move_analysis_tags_to_project_tags                     # dry run, all tenants
#     rake 'single_use:move_analysis_tags_to_project_tags[execute,foo.com]'  # move, one tenant
#     rake 'single_use:move_analysis_tags_to_project_tags[execute]'          # move, all tenants
namespace :single_use do
  desc "Copy AI analysis tags onto project tags. Dry run unless passed 'execute'."
  task :move_analysis_tags_to_project_tags, %i[execute host] => [:environment] do |_t, args|
    clashes = []

    summary = lambda do |_script|
      # rubocop:disable Rails/Output
      puts '   Survey question analyses: tags of the same name go onto one project tag.'
      puts "   Clashes (a public tag reused, its new taggings hidden from residents): #{clashes.size}"
      clashes.each { |clash| puts "     #{clash}" }
      # rubocop:enable Rails/Output
    end

    TenantScript.run(
      'move_analysis_tags_to_project_tags',
      args: args,
      description: 'copying AI analysis tags onto project tags',
      summary: summary
    ) do |tenant, script|
      mover = Analysis::ProjectTagMover.new(dry_run: script.dry_run?)
      Analysis::ProjectTagMover.projects.find_each do |project|
        report = mover.move_project!(project)
        context = { tenant: tenant.host, project_id: project.id, project_slug: project.slug }

        report[:tags_created].each { |name| script.reporter.add_create('InputTopic', { name: name, internal: true }, context: context) }
        script.reporter.add_change(nil, report, context: context)
        report[:clashes_with_public_tags].each { |name| clashes << "#{tenant.host} #{project.slug}: #{name}" }

        puts "#{tenant.host} #{project.slug}: #{report.except(:project_id, :project_slug)}" # rubocop:disable Rails/Output
      end
    end
  end
end
