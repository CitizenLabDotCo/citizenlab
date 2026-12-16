# frozen_string_literal: true

require_relative 'services/inputs_copier'

# Copies Taunusstein's open defects („akzeptiert") into its new defect reporter, with the topic and
# the person in charge the city chose, and notifies nobody (TAN-9211).
# See InputsCopier for what is copied and why.
#
#     rake single_use:copy_taunusstein_accepted_inputs              # dry run
#     rake 'single_use:copy_taunusstein_accepted_inputs[execute]'   # write
#
# Re-running it copies only the inputs that have no copy yet.
namespace :single_use do
  desc "Copy Taunusstein's open defects into its new defect reporter. Dry run unless passed 'execute'."
  task :copy_taunusstein_accepted_inputs, %i[execute] => [:environment] do |_t, args|
    host = 'gestalte.taunusstein.de'
    # The `created` activity of a copy whose original has no author left is logged under this admin.
    admin_email = 'moderator@citizenlab.co'
    source_phase_id = 'f770fe6e-cc5b-4824-a0b3-2a070887d941'
    dest_phase_id = 'e9fce17a-a471-4aa9-8ba7-91edee6325d3'
    accepted_status_id = '6269dd3a-cdd3-4f98-9a63-8f7efa411480'
    expected_count = 55

    # Topic of the old project => topic of the new one.
    topic_map = {
      '3d66801b-0c11-4275-90ac-70b023b7750c' => '10aeb648-5fed-4b5c-8da9-72b4f809d4e1', # Öffentliche Straße & Plätze => Gehwege, Straßen, Plätze
      'c3d4fd83-1f6b-454e-823d-fb75df14c37a' => 'd923e1ad-a58c-408d-9736-47668447afd1', # Verkehr => Verkehr, Straßenzustand (Infrastruktur)
      '9a7e5e08-a4c8-43d5-928e-3e27b807d754' => '924ca802-08b7-4965-bc21-73b104fa500f', # Wald & Flur => Bäume, Wald & Flur (Forst)
      'bd9a160f-1b09-4105-baee-22d787db248c' => '5f801df8-dcd9-4968-8dd9-73984d562a47', # Mehrzweckeinrichtung => Mehrzweckeinrichtungen (Vermietung)
      '6f65e4ec-25ac-4761-bc4d-befed9d5fa83' => 'e9f80d9d-8a14-4c02-9150-c67d824ab187', # Andere => Sonstiges
      '5ff362cb-68bd-48e7-b032-77bbe420d088' => '0c98344f-ddaa-4471-8a40-c8ca136fb6a2', # Sicherheit => Sicherheit und Ordnung
      '572bd9f7-c9f6-4e21-9b59-b4e629dbdff8' => '62b80112-ea6d-4ace-8ae8-0b551267cf56', # Vandalismus => Vandalismus
      '07d70071-8203-460f-a3db-a3b297c7a6b4' => 'e2848956-e03d-40b1-9ddc-bde7ba43b215' # Beleuchtung => Beschilderung, Beleuchtung
    }

    # Topic of the new project => the person in charge of it.
    assignees = {
      '10aeb648-5fed-4b5c-8da9-72b4f809d4e1' => 'fc8988dc-18d8-4256-96ac-5fdf0cdfa8cd',
      'd923e1ad-a58c-408d-9736-47668447afd1' => 'fc8988dc-18d8-4256-96ac-5fdf0cdfa8cd',
      'e2848956-e03d-40b1-9ddc-bde7ba43b215' => 'fc8988dc-18d8-4256-96ac-5fdf0cdfa8cd',
      '924ca802-08b7-4965-bc21-73b104fa500f' => '92268fea-5a29-465f-bfb4-c794c5efdb73',
      '5f801df8-dcd9-4968-8dd9-73984d562a47' => 'c1775ae1-b319-4fe6-a4a2-d20588c7f21c',
      'e9f80d9d-8a14-4c02-9150-c67d824ab187' => 'f56ebd34-31e8-431b-815d-06cfdab42cd3',
      '0c98344f-ddaa-4471-8a40-c8ca136fb6a2' => 'd9b5c01d-10c6-47ce-8f77-f2b5b6a53537',
      '62b80112-ea6d-4ace-8ae8-0b551267cf56' => 'f619ada8-7d35-435d-8ffd-fec38bba8b81'
    }

    # rubocop:disable Rails/Output
    Tenant.find_by!(host: host).switch do
      ideas = Phase.find(source_phase_id).ideas.published.where(idea_status_id: accepted_status_id)

      # A different count means the data moved since the ticket was written.
      found = ideas.count
      next puts "\nExpected #{expected_count} inputs to copy, found #{found}. Nothing was written." if found != expected_count

      copier = Tasks::SingleUse::Services::InputsCopier.new(
        ideas: ideas,
        dest_phase: Phase.find(dest_phase_id),
        topic_map: topic_map,
        assignees: assignees,
        admin: User.find_by_cimail(admin_email),
        dry_run: args[:execute] != 'execute'
      ).run

      print_section = lambda do |title, lines|
        next if lines.empty?

        puts "\n#{title}:"
        lines.each { |line| puts "   #{line}" }
      end

      print_section.call('Counts', copier.counts.map { |name, count| "#{name}: #{count}" })
      print_section.call('Errors (nothing was written)', copier.errors)
      print_section.call('Failed inputs', copier.failures)
      print_section.call('Warnings', copier.warnings)
    end
    # rubocop:enable Rails/Output
  end
end
