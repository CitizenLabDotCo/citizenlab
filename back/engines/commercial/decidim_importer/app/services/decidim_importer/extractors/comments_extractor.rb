# frozen_string_literal: true

module DecidimImporter
  module Extractors
    # Decidim proposal comments ──▶ Go Vocal `Comment` (always on an idea — Go Vocal comments aren't
    # polymorphic).
    #
    # Two columns say what a comment hangs off: `root_commentable` (the proposal → idea) and
    # `commentable` (the proposal, or the parent comment for a reply). Rows are processed shallow-first
    # (`depth` ascending) so a parent is registered before its replies. Authors filtered from the user
    # import (spam/unconfirmed) leave the comment author-less, which Go Vocal allows.
    #
    # Go Vocal shows one level of replies, so a reply to a reply hangs off the top-level comment instead,
    # starting with an @mention of the author it answered, as Go Vocal's own reply form does.
    class CommentsExtractor < BaseExtractor
      COLUMNS = {
        uid: 'uid',
        body: 'body',
        author: 'author',
        commentable: 'commentable',
        root_commentable: 'root_commentable',
        depth: 'depth',
        created_at: 'created_at',
        updated_at: 'updated_at'
      }.freeze

      # Opens a text block: a paragraph, a heading or a list item, alone or first in a list or quote.
      LEADING_TEXT_BLOCK = /\A\s*(?:<(?:ul|ol|blockquote)(?:\s[^>]*)?>\s*)?<(?:p|h[1-6]|li)(?:\s[^>]*)?>/

      # Replies to replies moved under their top-level comment, and how many of them got an @mention.
      attr_reader :flattened_replies, :mentioned_replies

      def initialize(*, **)
        super
        @flattened_replies = 0
        @mentioned_replies = 0
        @parent_uids = {} # comment uid → the uid of its Go Vocal parent
      end

      def run
        rows
          .sort_by { |row| present_value(row[COLUMNS[:depth]]).to_i }
          .filter_map { |row| build_comment(row) }
      end

      private

      def build_comment(row)
        uid = present_value(row[COLUMNS[:uid]])
        return nil if uid.nil?

        # Drop content-less locales (e.g. `<p><br></p>`) too, so a visually-empty comment is skipped
        # rather than aborting the import on Comment's body-presence validation.
        body = html_present_multiloc(multiloc(row[COLUMNS[:body]]))
        return skip(uid, 'blank body') if body.empty?

        idea = ref_map.fetch(present_value(row[COLUMNS[:root_commentable]]))
        return skip(uid, 'commented-on proposal not imported') if idea.nil?

        comment = Record.new('comment', {
          'body_multiloc' => body,
          'publication_status' => 'published',
          'created_at' => timestamp(row[COLUMNS[:created_at]]),
          'updated_at' => timestamp(row[COLUMNS[:updated_at]])
        })
        comment.reference('idea', idea)
        reference_author(comment, row)
        reference_parent(comment, row, uid)
        ref_map.register(uid, comment)
      end

      def reference_author(comment, row)
        author = ref_map.fetch(present_value(row[COLUMNS[:author]]))
        comment.reference('author', author) if author&.model_name == 'user'
      end

      # A reply points `commentable` at its parent comment (≠ the root proposal); resolve it only when
      # the parent was itself imported. A reply to a reply gets the parent's own parent (the top-level
      # comment, as rows run shallow-first) and mentions the author it answered.
      def reference_parent(comment, row, uid)
        commentable = present_value(row[COLUMNS[:commentable]])
        root = present_value(row[COLUMNS[:root_commentable]])
        return if commentable.nil? || commentable == root

        parent = ref_map.fetch(commentable)
        return unless parent&.model_name == 'comment'

        top_uid = @parent_uids[commentable]
        @parent_uids[uid] = top_uid || commentable
        comment.reference('parent', top_uid ? ref_map.fetch(top_uid) : parent)
        return unless top_uid

        @flattened_replies += 1
        mention_author(comment, parent)
      end

      # A mention span naming the Decidim user (the template has no user ids yet), with the name as
      # "First L.", the abbreviated form. It isn't linked until {Importer.resolve_comment_mentions!} swaps in
      # the imported user. Left out when the answered comment has no imported author, or one with no name.
      def mention_author(comment, parent)
        author = parent.attributes['author_ref']
        name = mention_name(author) if author
        return if name.blank?

        span = %(<span class="cl-mention-user" data-user-id="#{ERB::Util.html_escape(author['unique_code'])}" ) +
               %(data-link-profile="false">@#{ERB::Util.html_escape(name)}</span> )
        comment.attributes['body_multiloc'] = comment.attributes['body_multiloc'].transform_values do |body|
          prepend_mention(body, span)
        end
        @mentioned_replies += 1
      end

      # Puts the mention at the start of the first line of text: inside the opening text block of an HTML
      # body, in a paragraph of its own if the body starts with something else (an image, a table…), or in
      # front of plain text.
      def prepend_mention(body, span)
        return body.sub(LEADING_TEXT_BLOCK) { "#{Regexp.last_match(0)}#{span}" } if body.match?(LEADING_TEXT_BLOCK)
        return "<p>#{span.rstrip}</p>#{body}" if body.lstrip.start_with?('<')

        "#{span}#{body}"
      end

      def mention_name(author)
        first = author['first_name'].presence unless author['first_name'] == UsersExtractor::UNKNOWN_NAME
        last = author['last_name'].presence
        [first, last && "#{last[0]}."].compact.join(' ')
      end
    end
  end
end
