# frozen_string_literal: true

module DecidimImporter
  # Applies a dumped tenant-template to the current tenant: app-config patch, then the deserialize +
  # post-import passes (idea statuses, image cleaning, voting counts, timestamps, permissions, pages,
  # comment mentions).
  # The template is built separately by {TemplateCreator}.
  class Importer
    # A comment mention, and the user id of one that already names a Go Vocal user.
    MENTION_SPAN = %r{<span\b[^>]*\bclass="cl-mention-user"[^>]*>.*?</span>}m
    GO_VOCAL_USER_ID = /\A\h{8}-\h{4}-\h{4}-\h{4}-\h{12}\z/

    # Applies a dumped tenant-template YAML file to the current tenant, returning the deserializer's
    # created-ids hash. Project-moderator roles aren't applied here — they're driven by the sibling
    # `<base>.moderators.csv` and applied by {ModeratorAssigner} in the `import` rake task's finishing pass.
    #
    # Per-model matchers that reuse a record the tenant already holds instead of inserting a duplicate.
    # Always applied, so an import never aborts on a pre-existing record (e.g. an admin whose email is in
    # the export, which would fail the email-uniqueness validation). No-op on a fresh tenant. Matches on
    # stable identity: users by `unique_code` then case-insensitive email, folders by title slug
    # ({Slug.sanitize}), custom fields by `key`, content builder layouts by content buildable and `code`,
    # custom idea-statuses by title. Only custom statuses travel in the template (standard ones resolve by
    # code in {IdeaStatuses.resolve!}); their titles are matched in Ruby, best-effort — {StatusMapper} picks
    # each import's customs blind to the tenant, so an identical label reuses and a new one is created.
    #
    # Built fresh per apply (not a shared constant): the user matcher preloads the tenant's existing users
    # into in-memory maps ONCE, lazily on first use, and matches against those. A per-row DB lookup would
    # be an N+1 against a table that grows as the import inserts — quadratic for a 20k-user template — and
    # the snapshot is exactly right anyway (we only ever want to reuse users that pre-date this import).
    def self.reuse_matchers
      user_ids_by_code = nil
      user_ids_by_email = nil

      {
        'User' => lambda { |attrs, klass|
          user_ids_by_code ||= klass.where.not(unique_code: nil).pluck(:unique_code, :id).to_h
          user_ids_by_email ||= klass.pluck(:email, :id).each_with_object({}) do |(email, id), map|
            map[email.downcase] = id if email.present?
          end

          id = (code = attrs['unique_code']).present? ? user_ids_by_code[code] : nil
          # No unique_code match — fall back to email (e.g. a manually-created user).
          id ||= (email = attrs['email']).present? ? user_ids_by_email[email.downcase] : nil
          klass.find(id) if id
        },
        'CustomField' => MultiTenancy::Templates::ReuseMatchers.registration_custom_field,
        'ProjectFolders::Folder' => lambda { |attrs, klass|
          slug = Slug.sanitize((attrs['title_multiloc'] || {}).values.find(&:present?))
          klass.find_by(slug: slug) if slug
        },
        'IdeaStatus' => lambda { |attrs, klass|
          titles = (attrs['title_multiloc'] || {}).values.compact_blank
          next if titles.empty?

          klass.where(code: 'custom', participation_method: IdeaStatuses::PARTICIPATION_METHOD)
            .find { |status| status.title_multiloc.values.intersect?(titles) }
        },
        # A reused folder already carries the description layout a previous import gave it, and
        # `(content_buildable, code)` is unique — inserting a second one raises and aborts the apply.
        # Projects are never reused, so their `project_page` layouts always miss this and are created.
        'ContentBuilder::Layout' => lambda { |attrs, klass|
          buildable = attrs['content_buildable']
          code = attrs['code']
          klass.find_by(content_buildable: buildable, code: code) if buildable && code.present?
        }
      }
    end

    # @param import_uploads [Boolean] when false, every `remote_*_url` (images *and* file attachments) is
    #   stripped before deserialize — no external HTTP — e.g. for exports whose upload URLs are unreachable.
    # @param dropped_uploads [Array, nil] collects the uploads dropped before deserialize, for the run report
    #   (see {TemplateCleaner.dropped_upload}).
    def self.apply_template_file(path, import_uploads: true, dropped_uploads: nil)
      # Parsing a large, anchor-heavy template is a silent single-threaded pause before the first DB
      # query — bracket it so the log shows progress rather than an apparent hang.
      Rails.logger.info "Loading template #{path} (#{File.size(path) / 1_048_576} MB)…"
      template = YAML.load_file(path, aliases: true)
      Rails.logger.info 'Template loaded, resolving idea statuses…'
      apply_template(template, import_uploads: import_uploads, dropped_uploads: dropped_uploads)
    end

    # Deserializes an in-memory template into the current tenant and runs the post-import passes. Shared
    # by {.apply_template_file} and {TemplateCreator#import}. Returns the deserializer's created-ids hash.
    def self.apply_template(template, import_uploads: true, validate: true, dropped_uploads: nil)
      IdeaStatuses.resolve!(template)
      resolve_area_orderings!(template)
      dropped = TemplateCleaner.prepare_uploads!(template, import_uploads: import_uploads)
      dropped_uploads&.concat(dropped)
      TemplateCleaner.prune_fileless_attachments!(template)
      TemplateCleaner.prune_imageless_images!(template)
      # Suppress `touch: true` callbacks during the bulk load so imported records keep their template dates.
      created = ActiveRecord::Base.no_touching do
        MultiTenancy::Templates::TenantDeserializer.new.deserialize(
          template, validate: validate, reuse_by: reuse_matchers
        )
      end
      resolve_scope_areas!(template, created)
      recompute_voting_counts!(created)
      restore_update_timestamps(template, created)
      reconcile_permissions!
      provision_project_pages!(created)
      store_layout_text_images!(created)
      resolve_comment_mentions!(created)
      created
    end

    # Restores each created record's `updated_at` to its template date. `no_touching` stops `touch`
    # callbacks, but counter-cache `update_all`s (e.g. an idea's `comments_count`) bump it to import time
    # anyway; the template's records line up positionally with the per-model created ids, so we reset it.
    def self.restore_update_timestamps(template, created_object_ids)
      (template['models'] || {}).each do |model_name, records|
        klass = model_name.classify.safe_constantize
        next unless klass.respond_to?(:column_names) && klass.column_names.include?('updated_at')

        ids = created_object_ids[klass.name] || []
        next unless ids.size == records.size

        by_timestamp = Hash.new { |hash, key| hash[key] = [] }
        records.each_with_index do |attrs, i|
          timestamp = attrs['updated_at'].presence || attrs['created_at'].presence
          by_timestamp[timestamp] << ids[i] if timestamp
        end
        by_timestamp.each { |timestamp, group_ids| klass.where(id: group_ids).update_all(updated_at: timestamp) }
      end
    end

    # Resolves the scope→area pointer parked on each imported idea's `IdeaImport`.
    # {Extractors::IdeaAssociations#register_scope_area} seeds `extra_info['decidim_scope']` with the
    # (shared) attributes hash of the `Area` the idea's Decidim scope became; here — now that the area is
    # a real row — that hash is swapped for `{ 'area_id' => <uuid>, 'title_multiloc' => … }`, giving the
    # imported input a durable pointer back to its area (ideas have no first-class area association).
    # Idea-import/area template records line up positionally with the deserializer's created ids (same
    # trick as {.restore_update_timestamps}); a size mismatch skips the pass rather than mislinking. Run in
    # the target tenant.
    def self.resolve_scope_areas!(template, created_object_ids)
      idea_imports = template.dig('models', 'bulk_import_ideas/idea_import')
      areas = template.dig('models', 'area')
      return if idea_imports.blank? || areas.blank?

      idea_import_ids = created_object_ids['BulkImportIdeas::IdeaImport'] || []
      area_ids = created_object_ids['Area'] || []
      return unless idea_imports.size == idea_import_ids.size && areas.size == area_ids.size

      area_id_by_attrs = {}.compare_by_identity
      areas.each_with_index { |attrs, i| area_id_by_attrs[attrs] = area_ids[i] }

      idea_imports.each_with_index do |attrs, i|
        area_attrs = attrs['extra_info']&.fetch('decidim_scope', nil)
        area_id = area_attrs.is_a?(Hash) && area_id_by_attrs[area_attrs]
        next unless area_id

        resolved = { 'area_id' => area_id, 'title_multiloc' => area_attrs['title_multiloc'] }
        values = attrs['extra_info'].merge('decidim_scope' => resolved)
        attrs['extra_info'] = values
        BulkImportIdeas::IdeaImport.where(id: idea_import_ids[i]).update_all(extra_info: values)
      end
    end

    # Offsets each imported area's `ordering` past the tenant's existing areas (relative order kept).
    # `Area#ordering` is uniquely indexed and the deserializer doesn't reposition, so without this an
    # import into a tenant that already has areas — or a re-import — would collide. Run in the target tenant.
    def self.resolve_area_orderings!(template)
      areas = template.dig('models', 'area')
      return template if areas.blank?

      base = (::Area.maximum(:ordering) || -1) + 1
      areas.each { |attrs| attrs['ordering'] = base + attrs['ordering'] if attrs['ordering'] }
      template
    end

    # Backfills the `Permission` records the deserializer bypasses (it creates phases/projects directly,
    # skipping their SideFx) — e.g. a native-survey phase's nil `posting_permission` would 500 the admin. Idempotent.
    def self.reconcile_permissions!
      Permissions::PermissionsUpdateService.new.update_all_permissions
    end

    # Gives a default `project_page` layout to **this import's** projects that didn't get one from
    # {Extractors::DescriptionLayoutExtractor} (it only builds a page for projects with content), so
    # pre-existing (e.g. demo) projects are left untouched. The SideFx that normally creates the page is
    # bypassed by the deserializer, so without this those pages 404.
    def self.provision_project_pages!(created_object_ids)
      ids = created_object_ids['Project'] || []
      return if ids.empty?

      Project.where(id: ids).find_each do |project|
        ContentBuilder::LayoutProvisioningService.new.provision_for(project)
      end
    end

    # Stores the inline images in **this import's** layouts (static pages and project descriptions) as
    # `TextImage`s of their page or project, replacing each `<img>` with a reference, as the builder does
    # when it saves a layout. The deserializer bypasses that save path, so without this the images would
    # stay linked to the Decidim site. Only `RichTextMultiloc` bridge nodes hold images to store.
    def self.store_layout_text_images!(created_object_ids)
      ids = created_object_ids['ContentBuilder::Layout'] || []
      return if ids.empty?

      ContentBuilder::Layout.where(id: ids).find_each do |layout|
        layout.craftjs_json = ContentBuilder::LayoutTextImageService.new.swap_data_images(
          layout.craftjs_json, imageable: layout.content_buildable
        )
        layout.save!
      end
    end

    # Turns the mentions the template names by Decidim user (`data-user-id` = the user's `unique_code`, see
    # {Extractors::CommentsExtractor}) into Go Vocal mentions of the imported user, written by
    # {MentionService} as Go Vocal writes its own. A mention of a user that isn't there is left as plain text.
    # `update_column` keeps the comment's template dates. Scoped to this import's comments.
    def self.resolve_comment_mentions!(created_object_ids)
      ids = created_object_ids['Comment'] || []
      return if ids.empty?

      mention_service = MentionService.new
      Comment.where(id: ids).where('body_multiloc::text LIKE ?', '%cl-mention-user%').find_each do |comment|
        body = comment.body_multiloc.transform_values { |html| resolve_mentions(html, mention_service) }
        comment.update_column(:body_multiloc, body) if body != comment.body_multiloc
      end
    end

    # Rewrites only the mention spans, so the rest of the body stays as the sanitiser saved it. Spans that
    # already name a Go Vocal user (by UUID) are left alone.
    def self.resolve_mentions(html, mention_service)
      html.gsub(MENTION_SPAN) do |markup|
        span = Nokogiri::HTML.fragment(markup).at_css('span')
        uid = span['data-user-id'].to_s
        next markup if uid.match?(GO_VOCAL_USER_ID)

        user = User.find_by(unique_code: uid)
        next span.inner_html if user.nil?

        mention_service.add_span_around(mention_service.user_to_mention(user), user)
      end
    end

    # Recomputes each imported voting phase's basket/vote counters. `Basket`'s counts aren't a
    # counter_culture cache — `Basket.update_counts` recomputes them (submitted baskets only). Runs before
    # {.restore_update_timestamps} so its `update!` timestamp bumps get reset. Scoped to this import's phases.
    def self.recompute_voting_counts!(created_object_ids)
      ids = created_object_ids['Phase'] || []
      return if ids.empty?

      Phase.where(id: ids, participation_method: 'voting').find_each { |phase| Basket.update_counts(phase) }
    end

    # Applies the import's app-config patch (`<base>.app_config.json`) to the current tenant: additively
    # unions the export's locales into `core.locales` — *without* replacing the tenant's own set, so no
    # user is stranded and no `validate_locales` migration is needed — and allows+enables the feature flags
    # the import relies on (`project_static_pages`), merged onto whatever the
    # tenant already has. Nothing else in the app config is touched. Run before the template deserializes,
    # so its records have the locales they reference. Returns the locales added (empty when none/no file).
    def self.apply_import_app_config_file(path)
      return [] unless path && File.file?(path)

      patch_settings = JSON.parse(File.read(path))['settings']
      return [] unless patch_settings.is_a?(Hash)

      config = AppConfiguration.instance
      settings = config.settings
      added = union_locales!(settings, patch_settings.dig('core', 'locales'))
      merge_feature_flags!(settings, patch_settings)
      config.settings = settings
      config.save!
      added
    end

    # Adds any locales in `incoming` the tenant doesn't already have (order preserved, never dropping the
    # tenant's own). Mutates `settings` in place; returns the locales added.
    def self.union_locales!(settings, incoming)
      return [] unless incoming.is_a?(Array)

      current = Array(settings.dig('core', 'locales'))
      added = incoming - current
      return [] if added.empty?

      settings['core'] ||= {}
      settings['core']['locales'] = current + added
      added
    end

    # Merges every feature flag in the patch (every non-`core` settings key) onto the tenant's, so the
    # import's `allowed`/`enabled` switches are turned on without disturbing the tenant's other config.
    def self.merge_feature_flags!(settings, patch_settings)
      patch_settings.each do |key, value|
        next if key == 'core' || !value.is_a?(Hash)

        settings[key] = (settings[key] || {}).merge(value)
      end
    end
  end
end
