# frozen_string_literal: true

# == Schema Information
#
# Table name: content_builder_layouts
#
#  id                     :uuid             not null, primary key
#  content_buildable_type :string
#  content_buildable_id   :uuid
#  code                   :string           not null
#  enabled                :boolean          default(FALSE), not null
#  created_at             :datetime         not null
#  updated_at             :datetime         not null
#  craftjs_json           :jsonb            not null
#
# Indexes
#
#  index_content_builder_layouts_content_buidable_type_id_code  (content_buildable_type,content_buildable_id,code) UNIQUE
#
module ContentBuilder
  class Layout < ApplicationRecord
    include Files::FileAttachable
    # RichTextMultiloc is the "bridge" widget holding legacy WYSIWYG (Quill) HTML,
    # both from the descriptions that were migrated onto the builder and from
    # imports that still carry such HTML. Listing it here gives it the same HTML
    # sanitization and text extraction as the native text widgets.
    TEXT_CRAFTJS_NODE_TYPES = %w[TextMultiloc AccordionMultiloc RichTextMultiloc HtmlBlockMultiloc].freeze

    HOMEPAGE_CODE = 'homepage'

    belongs_to :content_buildable, polymorphic: true, optional: true
    has_many :query_snapshots, class_name: 'ContentBuilder::QuerySnapshot', dependent: :delete_all

    before_validation :swap_data_images, on: :create
    before_validation :set_craftjs_json, :sanitize_craftjs_json
    after_save :sync_file_attachments, :prune_query_snapshots

    validates :code, presence: true
    validate :validate_iframe_urls

    scope :with_widget_type, lambda { |*widget_types|
      with_widget = joins('CROSS JOIN jsonb_each(content_builder_layouts.craftjs_json) AS jsonb_each')
        .where("jsonb_each.value->'type'->>'resolvedName' in (?)", widget_types)
        .select(:id)

      where(id: with_widget)
    }

    def project_id
      content_buildable.try(:project_id)
    end

    # Creates and persists a copy of the layout, including all the images ({LayoutImage})
    # associated with it. The newly created layout is not associated with any content
    # buildable.
    # @return [Layout] the duplicated layout.
    def duplicate!
      dup.tap do |layout|
        transaction do
          LayoutImageService.new.image_elements(layout.craftjs_json).each do |img_elt|
            layout_image_copy = LayoutImage.find_by(code: img_elt['dataCode']).duplicate!
            img_elt['dataCode'] = layout_image_copy.code
          end

          layout.content_buildable = nil
          layout.save!
        end
      end
    end

    # Returns file IDs referenced by FileAttachment widgets in the given craftjs graph (the
    # layout's own by default).
    def referenced_file_ids(json = craftjs_json)
      return [] if json.blank?

      json.each_value.filter_map do |node|
        node.dig('props', 'fileId') if file_attachment_widget?(node)
      end
    end

    # Returns referenced file IDs that are not yet in the saved craftjs_json.
    def added_file_ids
      referenced_file_ids - referenced_file_ids(attribute_in_database(:craftjs_json))
    end

    # Points FileAttachment widgets at other files, e.g. the copies made by a project copy.
    # Writes the columns directly so copied content is not re-validated or re-sanitized.
    # @param file_id_mapping [Hash{String=>String}] old file ID => new file ID
    def remap_file_ids!(file_id_mapping)
      nodes = craftjs_json.each_value.select do |node|
        file_attachment_widget?(node) && file_id_mapping.key?(node.dig('props', 'fileId'))
      end
      return if nodes.empty?

      nodes.each { |node| node['props']['fileId'] = file_id_mapping[node['props']['fileId']] }
      update_columns(craftjs_json: craftjs_json, updated_at: Time.current)
      sync_file_attachments
    end

    # Syncs file attachments based on fileIds referenced in craftjs_json.
    # Creates new attachments for new fileIds and removes orphaned ones.
    def sync_file_attachments
      file_ids = referenced_file_ids
      cleanup_orphaned_file_attachments(file_ids)
      create_missing_file_attachments(file_ids)
    end

    # A snapshot is served to anyone who can read the layout and asks its query, so one
    # whose block was removed, or was only ever a draft checked during a run, would keep
    # serving its data.
    def prune_query_snapshots
      query_snapshots.where.not(query_hash: placed_query_hashes).delete_all
    end

    # @return [Array<String>] ids of the block versions the CustomBlock nodes pin.
    def placed_version_ids
      pins = custom_block_nodes.map { |node| node['props'].values_at('blockId', 'version') }
      return [] if pins.empty?

      CustomBlockVersion
        .where(custom_block_id: pins.map(&:first).uniq)
        .pluck(:id, :custom_block_id, :number)
        .filter_map { |id, block_id, number| id if pins.include?([block_id, number]) }
    end

    # Makes every node that pins +from+ pin +to+, a later version of the same
    # block. Not saved.
    # @return [Boolean] whether a node pinned +from+.
    def repin(from, to)
      nodes = custom_block_nodes.select do |node|
        node['props'].values_at('blockId', 'version') == [from.custom_block_id, from.number]
      end
      nodes.each { |node| node['props']['version'] = to.number }
      nodes.any?
    end

    private

    def custom_block_nodes
      (craftjs_json || {}).each_value.select do |node|
        node.is_a?(Hash) && Craftjs::Query.resolved_name(node) == 'CustomBlock' && node['props'].is_a?(Hash)
      end
    end

    # A version's queries and a snapshot's key are normalized by the same SQL sandbox
    # from the same string, so hashing the stored query gives the snapshot's key.
    def placed_query_hashes
      CustomBlockVersion
        .where(id: placed_version_ids)
        .pluck(:manifest)
        .flat_map { |manifest| manifest['queries'] || [] }
        .map { |sql| QuerySnapshot.hash_for(sql) }
    end

    def file_attachment_widget?(node)
      node.is_a?(Hash) && Craftjs::Query.resolved_name(node) == 'FileAttachment'
    end

    def validate_iframe_urls
      url_starts = %w[http:// https://]

      LayoutService.new.select_craftjs_elements_for_types(craftjs_json, ['IframeMultiloc']).each do |elt|
        url = elt.dig 'props', 'url'
        if url.present? && url_starts.none? { |url_start| url.starts_with?(url_start) }
          errors.add :craftjs_json, :iframe_url_invalid, url: url
        end
      end
    end

    def sanitize_craftjs_json
      self.craftjs_json = LayoutSanitizationService.new.sanitize craftjs_json
    end

    def set_craftjs_json
      return if code != HOMEPAGE_CODE || craftjs_json.present?

      craftjs_filepath = Rails.root.join('config/homepage/default_craftjs.json.erb')
      json_craftjs_str = ERB.new(File.read(craftjs_filepath)).result(binding)
      self.craftjs_json = ContentBuilder::LayoutImageService.new.swap_data_images(JSON.parse(json_craftjs_str))
    end

    # This ensures we process image data in a homepage layout created from the internal templates
    def swap_data_images
      return if code != HOMEPAGE_CODE || craftjs_json.blank?

      self.craftjs_json = ContentBuilder::LayoutImageService.new.swap_data_images(craftjs_json)
    end

    def cleanup_orphaned_file_attachments(referenced_file_ids)
      file_attachments.where.not(file_id: referenced_file_ids).destroy_all
    end

    def create_missing_file_attachments(file_ids)
      # CraftJS state is not update when referenced files are deleted. As a result,
      # there can be references to non-existing files.
      existing_file_ids = ::Files::File.where(id: file_ids).pluck(:id)

      existing_file_ids.each do |file_id|
        file_attachments.find_or_create_by!(file_id: file_id)
      end
    end
  end
end
