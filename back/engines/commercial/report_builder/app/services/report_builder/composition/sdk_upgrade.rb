# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Finds the chart blocks in the current tenant's reports that a change to the
    # chart SDK broke, and repairs them. Run by the +reporting:sdk_upgrade+ task.
    #
    # A block's compiled code imports the SDK at run time, so removing or renaming
    # an SDK export breaks every block that uses it. A broken block is found
    # without rendering it: its source no longer compiles or typechecks against
    # the SDK.
    #
    # Each version that reports place is built once. One that no longer builds is
    # repaired once by {BlockRepairer}, and every report that places it is saved
    # pinning the repaired version.
    class SdkUpgrade
      # The build diagnostics that mean the code does not run. The others are rules
      # about how a block is written, which a block that runs can predate.
      BROKEN_KINDS = %w[compile type].freeze

      # @param reporter [ScriptReporter]
      # @param execute [Boolean] false lists what is broken and repairs nothing.
      # @param note [String, nil] what changed in the SDK, e.g. "LineChart was
      #   renamed to TrendChart". Told to the model: a type error names what is
      #   gone, not what replaced it.
      def initialize(reporter:, execute:, note: nil)
        @reporter = reporter
        @execute = execute
        @note = note
      end

      def call
        return unless ContentBuilder::CustomBlockPolicy.feature_activated?

        layout_ids_by_version = placed_versions
        return if layout_ids_by_version.empty?

        # A repair runs the block's queries, which needs a user allowed to run them.
        @admin = User.oldest_admin
        return @reporter.add_error('no active admin to repair as', context: context) if @admin.nil?

        ContentBuilder::CustomBlockVersion.where(id: layout_ids_by_version.keys).find_each do |version|
          upgrade(version, layout_ids_by_version[version.id])
        rescue StandardError => e
          ErrorReporter.report(e, extra: { version_id: version.id })
          @reporter.add_error("#{e.class}: #{e.message}", context: context(version))
        end
      end

      private

      # Ids only: the layouts are loaded when their version is worked on, so they
      # are not held, or gone stale, while other charts are built and repaired.
      # @return [Hash{String => Array<String>}] version id => ids of the report
      #   layouts that place it.
      def placed_versions
        ContentBuilder::Layout
          .where(content_buildable_type: Report.name)
          .with_widget_type('CustomBlock')
          .find_each.with_object(Hash.new { |hash, key| hash[key] = [] }) do |layout, index|
            layout.placed_version_ids.each { |version_id| index[version_id] << layout.id }
          end
      end

      def upgrade(version, layout_ids)
        layouts = ContentBuilder::Layout.where(id: layout_ids).to_a
        return if layouts.empty?

        errors = build(version).diagnostics.select { |diagnostic| BROKEN_KINDS.include?(diagnostic.kind) }
        return if errors.empty?

        errors = errors.map { |diagnostic| "- #{diagnostic}" }.join("\n")
        broken = { block_id: version.custom_block_id, version: version.number, errors: errors }
        unless @execute
          return @reporter.add_change(broken, { repaired: false }, context: context(version, layouts))
        end

        fixed = repair(version, layouts.first, errors)
        @reporter.add_change(broken, { repaired: fixed.present? }, context: context(version, layouts))
        return layouts.each { |layout| repin(layout, version, fixed) } if fixed

        @reporter.add_error('could not be repaired; needs a person', context: context(version, layouts))
      end

      def repair(version, layout, failure)
        BlockRepairer.new(version, report: layout.content_buildable, author: @admin)
          .repair(["This chart no longer builds against the chart SDK:\n#{failure}", @note].compact.join("\n\n"))
      end

      # An error in one report must not stop the fix reaching the others.
      def repin(layout, version, fixed)
        return unless BlockRepairer.pin(layout.content_buildable, version, fixed, author: @admin)

        @reporter.add_change(
          { block_id: version.custom_block_id, version: version.number }, { version: fixed.number },
          context: context(version, [layout])
        )
      rescue StandardError => e
        ErrorReporter.report(e, extra: { version_id: version.id, layout_id: layout.id })
        @reporter.add_error("#{e.class}: #{e.message}", context: context(version, [layout]))
      end

      # @raise [ContentBuilder::CustomBlocks::RendererClient::Unavailable]
      def build(version)
        ContentBuilder::CustomBlocks::BlockBuilder.new.call(
          source: version.source,
          manifest: version.manifest.except('queries'),
          messages: version.messages,
          locales: version.messages.keys.presence
        )
      end

      def context(version = nil, layouts = [])
        {
          tenant: Tenant.current.host,
          block_id: version&.custom_block_id,
          version: version&.number,
          reports: layouts.map { |layout| { id: layout.content_buildable_id, name: layout.content_buildable.name } }
        }.compact
      end
    end
  end
end
