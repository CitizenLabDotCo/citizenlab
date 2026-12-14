# frozen_string_literal: true

# Undoes single_use:move_analysis_tags_to_project_tags (and the move that runs
# when a platform gets the redesigned back office) on one platform or all: the
# taggings the move added go, and the project tags it made once they have no
# taggings left. Taggings a person has taken over since stay. See
# Analysis::ProjectTagMoveUndoer.
#
#     rake single_use:undo_analysis_tag_move                     # dry run, all tenants
#     rake 'single_use:undo_analysis_tag_move[execute,foo.com]'  # undo, one tenant
namespace :single_use do
  desc "Undo the move of AI analysis tags to project tags. Dry run unless passed 'execute'."
  task :undo_analysis_tag_move, %i[execute host] => [:environment] do |_t, args|
    TenantScript.run('undo_analysis_tag_move', args: args, description: 'undoing the move of AI analysis tags to project tags') do |tenant, script|
      Analysis::ProjectTagMoveUndoer.new(dry_run: script.dry_run?).undo!.each do |report|
        context = { tenant: tenant.host, project_id: report[:project_id], project_slug: report[:project_slug] }
        report[:tags_deleted].each { |name| script.reporter.add_delete('InputTopic', name, context: context) }
        script.reporter.add_change(nil, report, context: context)

        puts "#{tenant.host} #{report[:project_slug]}: #{report.except(:project_id, :project_slug)}"
      end
    end
  end
end
