# frozen_string_literal: true

require 'rails_helper'

describe MultiTenancy::Templates::Utils do
  subject(:service) do
    described_class.new(template_bucket: template_bucket, s3_client: s3_client)
  end

  let(:s3_client) { Aws::S3::Client.new(stub_responses: true) }
  let(:template_bucket) { 'template-bucket' }

  describe '.s3_client' do
    it 'stays pinned to AWS eu-central-1 even when endpoint env vars are set' do
      stub_env(
        'AWS_ACCESS_KEY_ID' => 'test-key',
        'AWS_SECRET_ACCESS_KEY' => 'test-secret',
        'AWS_ENDPOINT_URL_S3' => 'https://s3.fr-par.scw.cloud',
        'AWS_ENDPOINT_URL' => 'https://s3.fr-par.scw.cloud'
      )

      client = described_class.s3_client

      expect(client.config.endpoint.to_s).to eq('https://s3.eu-central-1.amazonaws.com')
      expect(client.config.region).to eq('eu-central-1')
    end
  end

  describe '#internal_template_names' do
    it 'returns expected templates' do
      expect(service.internal_template_names)
        .to contain_exactly('base', 'e2etests_template')
    end
  end

  describe '#external_template_names' do
    context 'when reading the manifest' do
      it 'returns expected templates' do
        s3_client.stub_responses(:get_object, lambda { |context|
          expect(context.params).to eq(bucket: template_bucket, checksum_mode: 'ENABLED', key: 'foo/manifest.json')
          { body: '{"bar": {"required_locales": ["en"]}, "qux": {"required_locales": ["en"]}}' }
        })

        expect(service.external_template_names(prefix: 'foo'))
          .to contain_exactly('bar', 'qux')
      end
    end

    context 'when ignoring the manifest' do
      it 'returns expected templates' do
        prefix = 'foo' # release prefix
        expected_templates = %w[bar baz]

        s3_client.stub_responses(:list_objects_v2, lambda { |context|
          expect(context.params)
            .to eq(bucket: template_bucket, prefix: prefix, delimiter: '/models.yml')

          common_prefixes = expected_templates.map do |template|
            { prefix: "#{prefix}/#{template}/models.yml" }
          end

          { common_prefixes: common_prefixes }
        })

        names = service.external_template_names(prefix: prefix, ignore_manifest: true)
        expect(names).to match_array(expected_templates)
      end
    end

    context 'when there is no manifest' do
      before do
        # manifest.json does not exist
        s3_client.stub_responses(:get_object, 'NoSuchKey')
      end

      it 'returns expected templates' do
        prefix = 'foo' # release prefix
        expected_templates = %w[bar baz qux]

        s3_client.stub_responses(:list_objects_v2, lambda { |context|
          expect(context.params)
            .to eq(bucket: template_bucket, prefix: prefix, delimiter: '/models.yml')

          common_prefixes = expected_templates.map do |template|
            { prefix: "#{prefix}/#{template}/models.yml" }
          end

          { common_prefixes: common_prefixes }
        })

        names = service.external_template_names(prefix: prefix, ignore_manifest: true)
        expect(names).to match_array(expected_templates)
      end
    end
  end

  describe '#external_manifest' do
    it 'returns expected manifest' do
      s3_client.stub_responses(:get_object, lambda { |context|
        expect(context.params).to eq(bucket: template_bucket, checksum_mode: 'ENABLED', key: 'foo/manifest.json')
        { body: '{"template": {"required_locales": ["en"]}}' }
      })

      manifest = service.external_manifest(prefix: 'foo')
      expect(manifest).to eq('template' => { 'required_locales' => ['en'] })
    end
  end

  describe '#fetch_external_template_models' do
    it 'loads a template that uses model classes as keys' do
      s3_client.stub_responses(:get_object, lambda { |context|
        expect(context.params).to eq(bucket: template_bucket, checksum_mode: 'ENABLED', key: 'foo/bar/models.yml')
        { body: "models:\n  !ruby/class 'User':\n    user-1:\n      :locale: en\n" }
      })

      template = service.fetch_external_template_models('bar', prefix: 'foo')
      expect(template).to eq('models' => { User => { 'user-1' => { locale: 'en' } } })
    end

    it 'refuses a template that holds an object' do
      s3_client.stub_responses(:get_object, { body: "models:\n  !ruby/class 'User':\n    user-1: !ruby/object:User {}\n" })

      expect { service.fetch_external_template_models('bar', prefix: 'foo') }
        .to raise_error(Psych::DisallowedClass)
    end
  end

  # A deployment whose S3 credentials belong to another provider cannot reach the
  # bucket (it lives on GoVocal's AWS). Leaving TEMPLATE_BUCKET unset should
  # short-circuit every S3 call: the stubs raise so an unguarded one fails the test.
  context 'without a templates bucket' do
    subject(:service) { described_class.new(template_bucket: nil, s3_client: s3_client) }

    before do
      s3_client.stub_responses(:get_object, 'InvalidAccessKeyId')
      s3_client.stub_responses(:list_objects_v2, 'InvalidAccessKeyId')
    end

    it 'lists the internal templates only' do
      expect(service.template_names).to eq %w[base e2etests_template]
    end

    it 'builds a manifest of the internal templates only' do
      expect(service.template_manifest.keys).to contain_exactly('base', 'e2etests_template')
    end
  end

  describe '.user_locales' do
    where(:case_name, :expected_locales, :serialized_models) do
      [
        ['empty serialized models', [], {}],

        # internal template format
        ['single locale (internal template)', ['en'], { models: { 'user' => [
          { 'locale' => 'en' }
        ] } }],
        ['repeated locale (internal template)', ['en'], { models: { 'user' => [
          { 'locale' => 'en' },
          { 'locale' => 'en' }
        ] } }],
        ['multiple locales (internal template)', %w[en en-GB], { models: { 'user' => [
          { 'locale' => 'en' },
          { 'locale' => 'en-GB' }
        ] } }],

        # external template format
        ['single locale (external template)', ['en'], { models: { User => {
          'user-1' => { 'locale' => 'en' }
        } } }],
        ['multiple locales (external template)', %w[en en-GB], { models: { User => {
          'user-1' => { 'locale' => 'en' },
          'user-2' => { 'locale' => 'en-GB' }
        } } }]
      ]
    end

    with_them do
      it 'returns expected locales' do
        expect(described_class.user_locales(serialized_models)).to eq(expected_locales)
      end
    end
  end

  describe '.parse_yml' do
    it 'loads plain data, timestamps, dates, aliases and tagged plain strings' do
      template = described_class.parse_yml(<<~YAML)
        models:
          project:
            - &1
              title_multiloc:
                en: Project
              slug: !binary |-
                //4=
              internal_role: !!str '<<'
              created_at: 2026-01-02 03:04:05.000000000 Z
          phase:
            - project_ref: *1
              start_at: 2026-01-02
      YAML

      project = template.dig('models', 'project', 0)
      phase = template.dig('models', 'phase', 0)
      expect(project['title_multiloc']).to eq('en' => 'Project')
      expect(project['slug']).to eq("\xFF\xFE".b)
      expect(project['internal_role']).to eq('<<')
      expect(project['created_at']).to eq(Time.utc(2026, 1, 2, 3, 4, 5))
      expect(phase['start_at']).to eq(Date.new(2026, 1, 2))
      expect(phase['project_ref']).to be(project)
    end

    where(:case_name, :yaml) do
      [
        ['an object', "--- !ruby/object:OpenStruct\ntable: {}\n"],
        ['a model object', "--- !ruby/object:User {}\n"],
        ['an object nested in the models', "models:\n  project:\n    - slug: !ruby/object:Set\n        hash: {}\n"],
        ['a class', "--- !ruby/class 'User'\n"],
        ['a class used as a key', "models:\n  !ruby/class 'User': {}\n"],
        ['a module', "--- !ruby/module 'Kernel'\n"],
        ['a struct', "--- !ruby/struct:Struct::Tms\nutime: 1\n"],
        ['a regexp', "--- !ruby/regexp /a/\n"],
        ['a range', "--- !ruby/range 1..2\n"],
        ['a symbol', "--- :symbol\n"],
        ['a tagged symbol', "--- !ruby/symbol symbol\n"],
        ['a time object', "--- !ruby/object:Time {}\n"],
        ['a date object', "--- !ruby/object:Date {}\n"],
        ['a permitted class', "--- !ruby/class 'Time'\n"],
        ['a string tag on a mapping', "--- !!str\na: 1\n"],
        ['a binary tag on a mapping', "--- !binary\na: 1\n"],
        ['a tag in its long form', "--- !<tag:ruby.yaml.org,2002:object:Time> {}\n"],
        ['a set', "--- !set\na:\n"]
      ]
    end

    with_them do
      it 'refuses to load it' do
        expect { described_class.parse_yml(yaml) }.to raise_error(Psych::DisallowedClass)
      end
    end

    it 'refuses a template that sets an attribute of a permitted class' do
      zone_default = Time.zone_default
      yaml = "--- !str\nstr: !ruby/class 'Time'\nzone_default: injected\n"

      expect { described_class.parse_yml(yaml) }.to raise_error(Psych::DisallowedClass)
      expect(Time.zone_default).to eq(zone_default)
    ensure
      Time.zone_default = zone_default
    end
  end

  describe '.parse_external_template_yml' do
    it 'loads model classes as keys, symbols, binary strings, timestamps and aliases' do
      template = described_class.parse_external_template_yml(<<~YAML)
        models:
          !ruby/class 'Project':
            project-1: &1
              :slug: project
              :created_at: 2026-01-02 03:04:05.000000000 Z
          !ruby/class 'ProjectFolders::Folder':
            folder-1:
              :slug: !binary |-
                //4=
              :title: !!str '<<'
          !ruby/class 'Phase':
            phase-1:
              :project_ref: *1
              :start_at: 2026-01-02
      YAML

      models = template['models']
      expect(models.keys).to eq([Project, ProjectFolders::Folder, Phase])
      expect(models[Project]['project-1']).to eq(slug: 'project', created_at: Time.utc(2026, 1, 2, 3, 4, 5))
      expect(models[ProjectFolders::Folder]['folder-1'][:slug]).to eq("\xFF\xFE".b)
      expect(models[ProjectFolders::Folder]['folder-1'][:title]).to eq('<<')
      expect(models[Phase]['phase-1'][:start_at]).to eq(Date.new(2026, 1, 2))
      expect(models[Phase]['phase-1'][:project_ref]).to be(models[Project]['project-1'])
    end

    it 'loads what the tenant serializer writes' do
      create(:idea)
      template = MultiTenancy::Templates::TenantSerializer.new(Tenant.current).run

      expect(described_class.parse_external_template_yml(template.to_yaml)).to eq(template)
    end

    it 'loads a string that Psych writes with a tag' do
      template = { 'models' => { User => { 'user-1' => { bio_multiloc: { 'en' => '<<' } } } } }

      expect(described_class.parse_external_template_yml(template.to_yaml)).to eq(template)
    end

    where(:case_name, :yaml) do
      model_object = <<~YAML
        --- !ruby/object:User
        active_record_yaml_version: 2
        new_record: true
        raw_attributes: {}
        concise_attributes: []
      YAML

      [
        ['a model object', model_object],
        ['a model built from a mapping', "--- !map:User {}\n"],
        ['a model built from a hash', "--- !ruby/hash:User {}\n"],
        ['a model built from a sequence', "--- !seq:User []\n"],
        ['a model built from an array', "--- !ruby/array:User []\n"],
        ['a model built from a string', "--- !str:User foo\n"],
        ['a string tag on a mapping', "--- !!str\na: 1\n"],
        ['an object under a model key', "models:\n  !ruby/class 'User':\n    user-1: !ruby/object:OpenStruct\n      table: {}\n"],
        ['a class that is not a model', "models:\n  !ruby/class 'OpenStruct': {}\n"],
        ['an unknown class', "models:\n  !ruby/class 'NoSuchModel': {}\n"],
        ['a class tag on a mapping', "--- !ruby/class\na: 1\n"],
        ['a module', "models:\n  !ruby/module 'Kernel': {}\n"],
        ['a struct', "--- !ruby/struct:Struct::Tms\nutime: 1\n"],
        ['a regexp', "--- !ruby/regexp /a/\n"],
        ['a tag in its long form', "--- !<tag:ruby.yaml.org,2002:object:User> {}\n"],
        ['a set', "--- !set\na:\n"]
      ]
    end

    with_them do
      it 'refuses to load it' do
        expect { described_class.parse_external_template_yml(yaml) }.to raise_error(Psych::DisallowedClass)
      end
    end
  end
end
