# frozen_string_literal: true

require 'rails_helper'

RSpec.describe DecidimImporter::Extractors::CommentsExtractor do
  let(:ref_map) { DecidimImporter::RefMap.new }
  let(:mapper) { DecidimImporter::LocaleMapper.new }
  let(:idea) { DecidimImporter::Record.new('idea', { 'title_multiloc' => { 'fr-FR' => 'I' } }) }

  before do
    ref_map.register('decidim-proposal-1', idea)
    ref_map.register('decidim-user-1', DecidimImporter::Record.new('user', { 'email' => 'a@b.co' }))
  end

  def extract(rows)
    described_class.new(rows, ref_map, locale_mapper: mapper, primary_locale: 'fr-FR').run
  end

  def row(overrides = {})
    {
      'uid' => 'decidim-comment-1', 'body' => '{"fr":"Bonne idée"}', 'author' => 'decidim-user-1',
      'depth' => '0', 'commentable' => 'decidim-proposal-1', 'root_commentable' => 'decidim-proposal-1',
      'created_at' => '2023-02-11 10:00:00 +0100'
    }.merge(overrides)
  end

  it 'builds a published comment on the idea (via root_commentable) with its author' do
    attrs = extract([row]).first.attributes

    expect(attrs['body_multiloc']).to eq('fr-FR' => 'Bonne idée')
    expect(attrs['publication_status']).to eq('published')
    expect(attrs['idea_ref']).to be(idea.attributes)
    expect(attrs['author_ref']).to be(ref_map.fetch('decidim-user-1').attributes)
    expect(attrs).not_to have_key('parent_ref') # top-level comment
  end

  it 'references the parent comment only for a reply (commentable differs from root)' do
    parent = row
    reply = row(
      'uid' => 'decidim-comment-2', 'depth' => '1',
      'commentable' => 'decidim-comment-1', 'root_commentable' => 'decidim-proposal-1'
    )

    records = extract([reply, parent]) # processed shallow-first regardless of input order
    expect(records.map(&:key)).to eq(%w[decidim-comment-1 decidim-comment-2])
    expect(records.last.attributes['parent_ref']).to be(ref_map.fetch('decidim-comment-1').attributes)
  end

  describe 'replies to replies' do
    before do
      ref_map.register('decidim-user-2', DecidimImporter::Record.new('user',
        { 'unique_code' => 'decidim-user-2', 'first_name' => 'Léa', 'last_name' => 'Dupont' }))
      ref_map.register('decidim-user-3', DecidimImporter::Record.new('user',
        { 'unique_code' => 'decidim-user-3', 'first_name' => "O'Neil" }))
    end

    def reply(id, parent, depth, author:, body: '{"fr":"Réponse"}')
      row('uid' => "decidim-comment-#{id}", 'depth' => depth.to_s, 'commentable' => "decidim-comment-#{parent}",
        'author' => author, 'body' => body)
    end

    let(:extractor) { described_class.new(rows, ref_map, locale_mapper: mapper, primary_locale: 'fr-FR') }
    let(:rows) do
      [
        row,
        reply(2, 1, 1, author: 'decidim-user-2'),
        reply(3, 2, 2, author: 'decidim-user-3', body: '{"fr":"<p>Oui</p><p>Et non</p>"}'),
        reply(4, 3, 3, author: 'decidim-user-999'),
        reply(5, 4, 4, author: 'decidim-user-1')
      ]
    end

    def attrs(id)
      ref_map.fetch("decidim-comment-#{id}").attributes
    end

    def mention(uid, name)
      %(<span class="cl-mention-user" data-user-id="#{uid}" data-link-profile="false">@#{name}</span> )
    end

    it 'hangs them off the top-level comment, starting with an @mention of the author they answered' do
      extractor.run
      top = attrs(1)

      expect(attrs(2)['parent_ref']).to be(top) # a direct reply doesn't change
      expect(attrs(2)['body_multiloc']).to eq('fr-FR' => 'Réponse')
      expect(attrs(3)['parent_ref']).to be(top)
      expect(attrs(3)['body_multiloc'])
        .to eq('fr-FR' => "<p>#{mention('decidim-user-2', 'Léa D.')}Oui</p><p>Et non</p>")
      expect(attrs(4)['parent_ref']).to be(top)
      expect(attrs(4)['body_multiloc']).to eq('fr-FR' => "#{mention('decidim-user-3', 'O&#39;Neil')}Réponse")
      # The answered comment's author wasn't imported: moved, but no mention.
      expect(attrs(5)['parent_ref']).to be(top)
      expect(attrs(5)['body_multiloc']).to eq('fr-FR' => 'Réponse')
      expect([extractor.flattened_replies, extractor.mentioned_replies]).to eq([3, 2])
    end

    context 'with bodies that do not open with a paragraph' do
      let(:rows) do
        [
          row,
          reply(2, 1, 1, author: 'decidim-user-2'),
          reply(3, 2, 2, author: 'decidim-user-1', body: '{"fr":"<ul><li>Un</li><li>Deux</li></ul>"}'),
          reply(4, 2, 2, author: 'decidim-user-1', body: '{"fr":"<h2>Titre</h2><p>Oui</p>"}'),
          reply(5, 2, 2, author: 'decidim-user-1', body: '{"fr":"<img src=\"a.png\"><p>Oui</p>"}'),
          reply(6, 2, 2, author: 'decidim-user-1', body: '{"fr":"<pre>code</pre>"}')
        ]
      end

      it 'puts the mention at the start of the first line of text' do
        extractor.run
        lea = mention('decidim-user-2', 'Léa D.')

        expect(attrs(3)['body_multiloc']).to eq('fr-FR' => "<ul><li>#{lea}Un</li><li>Deux</li></ul>")
        expect(attrs(4)['body_multiloc']).to eq('fr-FR' => "<h2>#{lea}Titre</h2><p>Oui</p>")
        expect(attrs(5)['body_multiloc']).to eq('fr-FR' => %(<p>#{lea.rstrip}</p><img src="a.png"><p>Oui</p>))
        expect(attrs(6)['body_multiloc']).to eq('fr-FR' => "<p>#{lea.rstrip}</p><pre>code</pre>")
      end
    end

    it 'leaves the mention out when the answered author has no name' do
      ref_map.register('decidim-user-4', DecidimImporter::Record.new('user',
        { 'unique_code' => 'decidim-user-4', 'first_name' => DecidimImporter::Extractors::UsersExtractor::UNKNOWN_NAME }))
      extractor = described_class.new(
        [row, reply(2, 1, 1, author: 'decidim-user-4'), reply(3, 2, 2, author: 'decidim-user-1')],
        ref_map, locale_mapper: mapper, primary_locale: 'fr-FR'
      )
      extractor.run

      expect(attrs(3)['parent_ref']).to be(attrs(1))
      expect(attrs(3)['body_multiloc']).to eq('fr-FR' => 'Réponse')
      expect([extractor.flattened_replies, extractor.mentioned_replies]).to eq([1, 0])
    end
  end

  it 'imports a comment whose author was filtered out as author-less' do
    attrs = extract([row('author' => 'decidim-user-999')]).first.attributes
    expect(attrs).not_to have_key('author_ref')
  end

  it 'skips a comment whose commented-on proposal was not imported, and blank bodies' do
    extractor = described_class.new(
      [row('uid' => 'decidim-comment-9', 'root_commentable' => 'missing'),
        row('uid' => 'decidim-comment-8', 'body' => ''),
        # A visually-empty body (content-less HTML) is blank too, else Comment's validation aborts the import.
        row('uid' => 'decidim-comment-7', 'body' => '{"fr":"<p><br></p>"}')],
      ref_map, locale_mapper: mapper, primary_locale: 'fr-FR'
    )
    expect(extractor.run).to be_empty
    expect(extractor.skipped.map { |s| s[:uid] })
      .to contain_exactly('decidim-comment-9', 'decidim-comment-8', 'decidim-comment-7')
  end
end
