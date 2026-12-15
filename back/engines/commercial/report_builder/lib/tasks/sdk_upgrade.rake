# frozen_string_literal: true

# Repairs the generated chart blocks that a breaking change to the chart SDK
# (recharts, the component library) left broken, in every report that places
# them. Run it after deploying such a change. See ReportBuilder::Composition::SdkUpgrade.
#
# A chart counts as broken when its source no longer compiles or typechecks
# against the SDK. A dry run lists the broken charts and their reports. An
# execute also repairs them, with up to three paid model calls per broken chart.
# Charts that could not be repaired are listed as errors in the report.
#
# NOTE says what changed in the SDK. The model is told, so it replaces what is
# gone with what the upgrade put in its place.
#
#   rake reporting:sdk_upgrade                                        # dry run
#   NOTE='LineChart was renamed to TrendChart' rake 'reporting:sdk_upgrade[execute]'
#   NOTE='...' rake 'reporting:sdk_upgrade[execute,foo.com]'          # one tenant
namespace :reporting do
  desc 'Repair the generated charts an SDK upgrade broke (dry run unless [execute])'
  task :sdk_upgrade, %i[execute host] => [:environment] do |_task, args|
    TenantScript.run(
      'reporting_sdk_upgrade', args: args, description: 'repairing charts broken by an SDK upgrade'
    ) do |_tenant, script|
      ReportBuilder::Composition::SdkUpgrade.new(
        reporter: script.reporter, execute: script.execute?, note: ENV['NOTE'].presence
      ).call
    end
  end
end
