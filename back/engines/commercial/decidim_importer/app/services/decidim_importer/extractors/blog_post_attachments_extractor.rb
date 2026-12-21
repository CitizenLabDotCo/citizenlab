# frozen_string_literal: true

module DecidimImporter
  module Extractors
    # Decidim blog post attachments (the blogs component's `03---attachments.csv`) ──▶ Go Vocal files on the
    # post's static page ({Extractors::BlogPostsExtractor}). Shared record shape in {AttachmentExtractor}.
    #
    # A page shows its files through its layout, so each file also gets a `FileAttachment` widget in the
    # page body, after the text, as {ContentBuilder::CustomPageLayoutService} places a page's files. The
    # layout's `sync_file_attachments` attaches the file to the layout on save. Runs after the blog posts.
    class BlogPostAttachmentsExtractor < AttachmentExtractor
      attaches_to 'static_page', noun: 'post'

      # Files placed on a page, and how many pages got at least one.
      attr_reader :attached_files

      def initialize(*, **)
        super
        @attached_files = 0
        @pages_with_files = Set.new
      end

      def pages_with_files
        @pages_with_files.size
      end

      private

      def build_attachment(row)
        file = super
        return file if file.nil?

        post_uid = present_value(row[COLUMNS[:attached_to]])
        add_file_node(ref_map.fetch("#{post_uid}-layout"), file.attributes['id'])
        @attached_files += 1
        @pages_with_files << post_uid
        file
      end

      def add_file_node(layout, file_id)
        craftjs = layout.attributes['craftjs_json']
        body_id = ContentBuilder::CustomPageLayoutService::BODY_ID
        node_id = "#{ContentBuilder::CustomPageLayoutService::FILE_ID_PREFIX}#{file_id}"
        craftjs[node_id] = ContentBuilder::Craftjs::Nodes.file_attachment(file_id, body_id)
        craftjs[body_id]['nodes'] << node_id
      end
    end
  end
end
