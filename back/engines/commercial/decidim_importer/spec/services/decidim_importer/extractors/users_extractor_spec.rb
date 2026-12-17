# frozen_string_literal: true

require 'rails_helper'
require_relative '../../../fixtures/decidim_export_fixture'

RSpec.describe DecidimImporter::Extractors::UsersExtractor do
  let(:ref_map) { DecidimImporter::RefMap.new }
  let(:mapper) { DecidimImporter::LocaleMapper.new }

  def extract(rows, extra_text_field_keys: [], **)
    described_class.new(
      rows, ref_map, locale_mapper: mapper, primary_locale: 'fr-FR',
      extra_text_field_keys: extra_text_field_keys, **
    ).run
  end

  def row(overrides = {})
    {
      'uid' => 'decidim-user-1', 'name' => 'Marie Curie', 'email' => 'marie@example.fr',
      'confirmed_at' => '2020-01-01', 'locale' => 'fr', 'about' => 'Chercheuse',
      'personal_url' => 'https://marie.example.fr', 'admin' => 'true',
      'extended_data' => '{"gender":"female","phone_number":"+33123","date_of_birth":"1967-11-07"}'
    }.merge(overrides)
  end

  def answer_records(record)
    ref_map.records.select do |r|
      r.model_name == 'custom_field_answer' && r.attributes['answerable_ref'].equal?(record.attributes)
    end
  end

  def answer_pairs(record)
    answer_records(record).map { |r| r.attributes.values_at('key', 'value') }
  end

  it 'maps a confirmed user with unique_code from uid, mapped locale, bio and demographics' do
    user = extract([row]).first
    attrs = user.attributes

    expect(attrs['email']).to eq 'marie@example.fr'
    expect(attrs['locale']).to eq 'fr-FR'
    expect(attrs['unique_code']).to eq 'decidim-user-1'
    expect(attrs['first_name']).to eq 'Marie'
    expect(attrs['last_name']).to eq 'Curie'
    expect(attrs['imported']).to be true
    expect(attrs['roles']).to eq [{ 'type' => 'admin' }]
    expect(answer_pairs(user)).to contain_exactly(%w[gender female], ['birthyear', 1967])
    expect(attrs['bio_multiloc']['fr-FR']).to include('Chercheuse').and include('https://marie.example.fr')
    # No password is migrated — imported accounts are passwordless until claimed.
    expect(attrs).not_to have_key('password')
  end

  describe 'the locale' do
    where(:case_name, :platform_locales, :expected) do
      [
        ['is kept when the platform offers it', %w[fr-FR en], 'en'],
        ['is the primary locale when the platform does not offer it', %w[fr-FR], 'fr-FR'],
        ["is kept when the platform's locales are unknown", [], 'en']
      ]
    end

    with_them do
      it 'is resolved against the platform locales' do
        user = extract([row('locale' => 'en')], platform_locales: platform_locales).first
        expect(user.attributes['locale']).to eq(expected)
      end
    end
  end

  it 'strips @ from names (invalid in the User model) and falls back to Unknown if nothing remains' do
    stripped = extract([row('name' => 'Jean @Dupont')]).first.attributes
    expect(stripped['first_name']).to eq 'Jean'
    expect(stripped['last_name']).to eq 'Dupont'

    blank = extract([row('uid' => 'decidim-user-2', 'name' => '@')]).first.attributes
    expect(blank['first_name']).to eq 'Unknown'
    expect(blank).not_to have_key('last_name')
  end

  it 'skips deleted, blocked, unconfirmed and email-less accounts' do
    rows = [
      row('uid' => 'decidim-user-3', 'deleted_at' => '2021'),
      row('uid' => 'decidim-user-4', 'blocked' => 'true'),
      row('uid' => 'decidim-user-5', 'confirmed_at' => ''),
      row('uid' => 'decidim-user-6', 'email' => '')
    ]
    expect(extract(rows)).to be_empty
  end

  it 'skips accounts whose email domain is on the Go Vocal blacklist' do
    blacklisted = EmailDomainBlacklist.load.first
    spam = row('uid' => 'decidim-user-8', 'email' => "spammer@#{blacklisted}")
    legit = row('uid' => 'decidim-user-9', 'email' => 'real@example.org')

    records = extract([spam, legit])

    expect(records.map { |r| r.attributes['email'] }).to eq(['real@example.org'])
  end

  it 'registers users under their Decidim uid for later joins' do
    extract([row('uid' => 'decidim-user-7', 'email' => 'jean@y.fr')])
    expect(ref_map.fetch('decidim-user-7').attributes['email']).to eq 'jean@y.fr'
  end

  it 'presets a unique slug from the uid so the model skips its (O(n²)) slug generation on insert' do
    attrs = extract([row('uid' => 'decidim--user--159')]).first.attributes
    expect(attrs['slug']).to eq 'decidim-user-159'
    expect(attrs['slug']).to match(Sluggable::SLUG_REGEX)
  end

  it 'collapses two accounts sharing an email (case-insensitively) into one, aliasing the duplicate uid' do
    records = extract([
      row('uid' => 'decidim-user-1', 'email' => 'Shared@Example.fr'),
      row('uid' => 'decidim-user-2', 'email' => 'shared@example.fr')
    ])

    # only one user is emitted, but both uids resolve to it (so authorship/follow refs still resolve)
    expect(records.size).to eq(1)
    first = ref_map.fetch('decidim-user-1')
    expect(ref_map.fetch('decidim-user-2')).to be(first)
    expect(first.attributes['email']).to eq 'Shared@Example.fr'
  end

  it 'reads gender and birthyear out of extended_data JSON as answers to the registered fields' do
    gender_field = ref_map.register('decidim-userfield-gender', DecidimImporter::Record.new('custom_field', { 'key' => 'gender' }))
    user = extract([row('extended_data' => '{"gender":"other","date_of_birth":"1990-05-12"}')]).first

    expect(answer_pairs(user)).to contain_exactly(%w[gender unspecified], ['birthyear', 1990])
    gender_answer = answer_records(user).find { |r| r.attributes['key'] == 'gender' }
    expect(gender_answer.attributes['custom_field_ref']).to be(gender_field.attributes)
  end

  it 'leaves out and counts the birth years Go Vocal would reject' do
    extractor = described_class.new(
      [
        row('uid' => 'decidim-user-1', 'extended_data' => '{"date_of_birth":"2075-01-01"}'),
        row('uid' => 'decidim-user-2', 'email' => 'b@example.fr', 'extended_data' => '{"date_of_birth":"0024-03-02"}'),
        row('uid' => 'decidim-user-3', 'email' => 'c@example.fr', 'extended_data' => '{"date_of_birth":"1985-06-15"}')
      ],
      ref_map, locale_mapper: mapper, primary_locale: 'fr-FR'
    )
    future, ancient, valid = extractor.run

    expect(answer_pairs(future)).to be_empty
    expect(answer_pairs(ancient)).to be_empty
    expect(answer_pairs(valid)).to contain_exactly(['birthyear', 1985])
    expect(extractor.dropped_birthyears).to eq 2
  end

  it 'copies configured extra text fields out of extended_data as answers' do
    rows = [row('extended_data' => '{"gender":"female","phone_number":"+33123","postal_code":"75001"}')]
    user = extract(rows, extra_text_field_keys: %w[phone_number postal_code]).first
    expect(answer_pairs(user)).to contain_exactly(
      %w[gender female], ['phone_number', '+33123'], %w[postal_code 75001]
    )
  end

  it 'anonymises names and emails when asked, while still filtering on the real email' do
    blacklisted = EmailDomainBlacklist.load.first
    records = described_class.new(
      [row('email' => 'marie.curie@example.fr'),
        row('uid' => 'decidim-user-2', 'email' => "spam@#{blacklisted}")],
      ref_map, locale_mapper: mapper, primary_locale: 'fr-FR', anonymize_users: true
    ).run

    # The spam account is still skipped based on its real (blacklisted) domain.
    expect(records.size).to eq(1)
    attrs = records.first.attributes
    expect(attrs['email']).to match(/\Auser-[0-9a-f]{12}@example\.org\z/)
    expect(attrs['email']).not_to include('marie.curie')
    expect(attrs['first_name']).to be_present
    expect(attrs['last_name']).to be_present
    expect(attrs['unique_code']).to eq('decidim-user-1') # join key preserved
  end

  it 'strips every directly-identifying field when anonymising, keeping only coarse demographics' do
    user = described_class.new(
      [row('avatar' => 'https://decidim.example/avatars/marie.png')],
      ref_map, locale_mapper: mapper, primary_locale: 'fr-FR',
      extra_text_field_keys: %w[phone_number], anonymize_users: true
    ).run.first
    attrs = user.attributes

    # The real bio (about + personal URL), avatar and free-text phone number must not survive.
    expect(attrs).not_to have_key('bio_multiloc')
    expect(attrs).not_to have_key('remote_avatar_url')
    expect(answer_pairs(user)).to contain_exactly(%w[gender female], ['birthyear', 1967])
  end

  it 'derives a unique anonymised email per user (from the uid)' do
    records = described_class.new(
      [row('uid' => 'decidim-user-1'), row('uid' => 'decidim-user-2', 'email' => 'other@example.fr')],
      ref_map, locale_mapper: mapper, primary_locale: 'fr-FR', anonymize_users: true
    ).run
    expect(records.map { |r| r.attributes['email'] }.uniq.size).to eq(2)
  end

  context 'with the real Decidim export fixture' do
    let(:rows) do
      DecidimImporter::CsvReader.read(
        File.join(DecidimImporter::DecidimExportFixture.csv_root, '02--users.csv')
      )
    end
    let(:records) { extract(rows) }

    it 'imports every confirmed, non-deleted, non-blocked user from the export' do
      expected = rows.count do |r|
        r['confirmed_at'].to_s.strip.present? &&
          r['deleted_at'].to_s.strip.empty? &&
          r['blocked'].to_s.strip.downcase != 'true' &&
          r['email'].to_s.strip.present?
      end
      expect(records.size).to eq(expected)
    end

    it "promotes the export's admin to a Go Vocal admin role" do
      admin_record = records.find { |r| r.attributes['unique_code'] == 'decidim-user-1' }
      expect(admin_record.attributes['roles']).to eq [{ 'type' => 'admin' }]
      expect(answer_pairs(admin_record)).to include(%w[gender unspecified])
    end
  end
end
