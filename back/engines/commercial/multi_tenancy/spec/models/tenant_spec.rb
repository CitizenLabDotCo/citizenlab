# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Tenant do
  describe 'Default factory' do
    it 'is valid' do
      expect(build(:tenant)).to be_valid
    end
  end

  describe 'a host that contains SQL' do
    # No spaces, underscores or uppercase characters, which an earlier format check refused.
    let(:host) { %(x.y";create\tschema\tinjected;--.z) }

    def injected?
      described_class.connection.select_value("SELECT count(*) FROM pg_namespace WHERE nspname = 'injected'").positive?
    end

    it 'is refused on create and on update' do
      expect(build(:tenant, host: host)).to be_invalid

      tenant = create(:tenant, host: 'lowercase.example.com')
      expect(tenant.update(host: host)).to be(false)
      expect(injected?).to be(false)
    end

    it 'does not run when the validation is skipped on create' do
      expect { build(:tenant, host: host).save!(validate: false) }.to raise_error(ArgumentError, /Unsafe schema name/)
      expect(injected?).to be(false)
    end

    it 'does not run when the schema is renamed, listed or deleted' do
      tenant = create(:tenant, host: 'lowercase.example.com')
      tenant.host = host
      tenant.without_config_sync { |t| t.save!(validate: false) }

      expect(described_class.connection.schema_exists?(described_class.host_to_schema_name(host))).to be(true)
      expect(AppConfiguration.from_tenants([tenant]).pluck(:id)).to eq [tenant.id]
      expect { tenant.destroy! }.to raise_error(ArgumentError, /Unsafe schema name/)
      expect(injected?).to be(false)
    end
  end

  describe 'host format validation' do
    it 'rejects an invalid host on create' do
      expect(build(:tenant, host: 'Uppercase.example.com')).to be_invalid
    end

    it 'rejects a change to an invalid host' do
      tenant = create(:tenant, host: 'lowercase.example.com')
      tenant.host = 'Uppercase.example.com'

      expect(tenant).to be_invalid
    end

    # A host that got in without passing through the model — the tenant clone service inserts
    # with raw SQL — used to make the whole record unsavable for good, blocking its own
    # soft-delete and every rake task that iterates tenants and saves them.
    it 'does not re-check a persisted host that has not changed' do
      tenant = create(:tenant, host: 'uppercase.example.com')
      tenant.update_column(:host, 'Uppercase.example.com')
      tenant.reload

      tenant.deleted_at = Time.zone.now

      expect(tenant).to be_valid
    end
  end

  describe '#switch!' do
    let_it_be(:other_tenant) { create(:tenant, name: 'other-tenant') }

    around do |example|
      tenant = described_class.current
      example.run
      tenant.switch!
    end

    it 'updates the current tenant and app configuration' do
      expect(AppConfiguration.instance.name).to eq('test-tenant')

      # Twice because of the second call in the :after hook defined in RSpec.configure
      expect(Current).to receive(:reset_tenant).twice.and_call_original

      other_tenant.switch!

      expect(AppConfiguration.instance.name).to eq('other-tenant')
      expect(described_class.current).to eq(other_tenant)
    end

    it 'switches successfully into the tenant' do
      other_tenant.switch!
      expect(described_class.current).to eq(other_tenant)
    end

    it 'sets Time.zone to the tenant timezone' do
      timezone_before = AppConfiguration.timezone
      timezone_after = other_tenant.switch do
        AppConfiguration.instance.settings['core']['timezone'] = 'America/New_York'
        AppConfiguration.instance.save!
        AppConfiguration.timezone
      end

      expect { other_tenant.switch! }
        .to change(Time, :zone)
        .from(timezone_before)
        .to(timezone_after)
    end

    it 'fails when the tenant is not persisted' do
      tenant = build(:tenant, host: 'unused.hostname.com')
      expect { tenant.switch! }.to raise_error(Apartment::TenantNotFound)
    end
  end

  describe '#switch' do
    let_it_be(:other_tenant) { create(:tenant, name: 'other-tenant') }

    it '...' do
      expect(AppConfiguration.instance.name).to eq('test-tenant')

      other_tenant.switch do
        expect(AppConfiguration.instance.name).to eq('other-tenant')
      end

      expect(AppConfiguration.instance.name).to eq('test-tenant')
    end

    it 'runs the block in the tenant context' do
      current_tenant = other_tenant.switch { described_class.current }
      expect(current_tenant).to eq(other_tenant)
    end

    it 'sets Time.zone to the tenant timezone inside the block and restores it after' do
      timezone_before = AppConfiguration.timezone
      timezone_after = other_tenant.switch do
        AppConfiguration.instance.settings['core']['timezone'] = 'America/New_York'
        AppConfiguration.instance.save!
        AppConfiguration.timezone
      end

      expect(Time.zone).to eq(timezone_before)
      other_tenant.switch { expect(Time.zone).to eq(timezone_after) }
      expect(Time.zone).to eq(timezone_before)
    end

    it 'fails if the tenant is not persisted' do
      tenant = build(:tenant, host: 'unused.hostname.com')
      expect do
        tenant.switch { User.first }
      end.to raise_error(Apartment::TenantNotFound)
    end
  end

  describe 'Apartment::Tenant.reset' do
    it 'resets Time.zone to the Rails default' do
      AppConfiguration.instance.settings['core']['timezone'] = 'America/New_York'
      AppConfiguration.instance.save!

      expect { Apartment::Tenant.reset }
        .to change { Time.zone.name }
        .from('America/New_York')
        .to(Rails.application.config.time_zone)
    end
  end

  describe '#current' do
    it 'works for tenants marked as deleted' do
      described_class.current.update(deleted_at: Time.zone.now)
      expect { described_class.current }.not_to raise_error(ActiveRecord::RecordNotFound)
    end
  end

  describe 'deleted scope' do
    it 'returns deleted tenants' do
      expect { described_class.current.update(deleted_at: Time.zone.now) }
        .to change { described_class.deleted.count }.by(1)
    end
  end

  describe 'not_deleted scope' do
    it 'returns tenants that are not marked as deleted' do
      expect { described_class.current.update(deleted_at: Time.zone.now) }
        .to change { described_class.not_deleted.count }.by(-1)
    end
  end

  describe 'with_lifecycle scope' do
    before_all do
      create(:tenant, lifecycle: 'active') # 2 active tenants with the test-tenant
      create(:tenant, lifecycle: 'churned')
    end

    specify { expect(described_class.with_lifecycle('active').count).to eq(2) }
    specify { expect(described_class.churned.count).to eq(1) }
  end

  describe 'tenants prioritized by lifecycle importance' do
    let!(:churned_tenant) { create(:tenant, lifecycle: 'churned') }
    let!(:expired_trial_tenant) { create(:tenant, lifecycle: 'expired_trial') }
    let!(:demo_tenant) { create(:tenant, lifecycle: 'demo') }
    let!(:active_tenant) { create(:tenant, lifecycle: 'active') } # 2 active tenants with the test-tenant
    let!(:trial_tenant) { create(:tenant, lifecycle: 'trial') }

    it 'returns tenants prioritized by lifecycle' do
      prioritized = described_class.prioritize(described_class.all)
      expect(prioritized.count).to eq(6)
      expect(prioritized.map { |t| t[:settings]['core']['lifecycle_stage'] }).to eq %w[active active trial demo expired_trial churned]
    end
  end

  describe 'Apartment tenant' do
    it 'is created on create' do
      host = 'something-else.com' # a different host than the default test tenant
      tenant = create(:tenant, host: host)
      expect { Apartment::Tenant.switch!(tenant.schema_name) }.not_to raise_error(Apartment::TenantNotFound)
    end

    it 'is deleted on destroy' do
      t = create(:tenant, host: 'something.else-than-the-default-test-tenant')
      expect(Apartment::Tenant).to receive(:drop).with(t.host.tr('.', '_'))
      t.destroy
    end

    it 'deletes the tenant que_jobs on destroy' do
      tenant = create(:tenant, host: 'something.else-than-the-default-test-tenant')
      tenant_job = create(:que_job, tenant_schema_name: tenant.schema_name)
      other_job = create(:que_job, tenant_schema_name: described_class.current.schema_name)

      expect { tenant.destroy! }.to change(QueJob, :count).by(-1)

      expect(QueJob.exists?(tenant_job.id)).to be false
      expect(QueJob.exists?(other_job.id)).to be true
    end

    # Both +delete_apartment_tenant+ and +delete_que_jobs+ are +after_destroy+ callbacks, so they
    # run inside the transaction opened by +destroy!+, on the same connection. Postgres DDL is
    # transactional, so rolling that transaction back must restore the schema *and* the que_jobs
    # rows. This is what makes the relative order of the two callbacks irrelevant: no other
    # connection can observe a dropped schema whose jobs are still queued.
    it 'rolls back the schema drop and the que_jobs deletion together' do
      tenant = create(:tenant, host: 'something.else-than-the-default-test-tenant')
      job = create(:que_job, tenant_schema_name: tenant.schema_name)

      ActiveRecord::Base.transaction(requires_new: true) do
        tenant.destroy!

        # Inside the transaction, both effects are already visible to this connection.
        expect(Apartment.connection.schema_exists?(tenant.schema_name)).to be false
        expect(QueJob.exists?(job.id)).to be false

        raise ActiveRecord::Rollback
      end

      expect(Apartment.connection.schema_exists?(tenant.schema_name)).to be true
      expect(QueJob.exists?(job.id)).to be true
      expect(described_class.exists?(tenant.id)).to be true
    end

    it 'fails on a duplicate hostname' do
      create(:tenant)
      expect(build(:tenant, host: described_class.current.host)).to be_invalid
    end
  end

  describe 'Getting the current tenant' do
    it 'succeeds with the correct tenant' do
      tenant = described_class.find_by(host: 'example.org')
      expect(described_class.current).to match(tenant)
    end
  end

  context 'when updated' do
    it 'persists & synchronizes only the dirty attributes' do
      tenant = described_class.current
      another_tenant_ref = described_class.find(tenant.id)

      # The +created_at+ attribute is modified through the other reference.
      new_created_at = another_tenant_ref.created_at + 1
      another_tenant_ref.update!(created_at: new_created_at)

      # The value of the +created_at+ attribute of +app_config+ is now stale, but it's
      # not dirty and as such the update should not persist it.
      tenant.update!(updated_at: Time.zone.now)
      tenant.reload

      expect(tenant.created_at).to eq(new_created_at)
      expect(AppConfiguration.instance.reload.created_at).to eq(new_created_at)
    end
  end

  describe 'safe_switch_each' do
    it 'switches to each tenant by priority (using current tenant)' do
      described_class.find_by(host: 'example.org').update!(creation_finalized_at: nil)
      {
        'tenant1.example.com' => 'expired_trial',
        'tenant2.example.com' => 'active',
        'tenant3.example.com' => 'demo'
      }.each do |host, lifecycle|
        create(:tenant, host: host, lifecycle: lifecycle, creation_finalized_at: Time.zone.now)
      end
      collected_hosts = []
      described_class.safe_switch_each { collected_hosts << described_class.current.host }
      expect(collected_hosts).to eq(%w[tenant2.example.com tenant3.example.com tenant1.example.com])
    end

    it 'switches to each tenant by priority (using tenant param)' do
      described_class.find_by(host: 'example.org').update!(creation_finalized_at: nil)
      {
        'tenant1.example.com' => 'demo',
        'tenant2.example.com' => 'active',
        'tenant3.example.com' => 'expired_trial'
      }.each do |host, lifecycle|
        create(:tenant, host: host, lifecycle: lifecycle, creation_finalized_at: Time.zone.now)
      end
      collected_hosts = []
      described_class.safe_switch_each { |tenant| collected_hosts << tenant.host }
      expect(collected_hosts).to eq(%w[tenant2.example.com tenant1.example.com tenant3.example.com])
    end

    it 'skips tenants that are marked as deleted or didn\'t finalize creation by default' do
      described_class.find_by(host: 'example.org')
      create(:tenant, host: 'tenant1.example.com', creation_finalized_at: Time.zone.now, deleted_at: Time.zone.now)
      create(:tenant, host: 'tenant2.example.com', creation_finalized_at: nil, deleted_at: nil)
      collected_hosts = []
      described_class.safe_switch_each { |tenant| collected_hosts << tenant.host }
      expect(collected_hosts).to eq(%w[example.org])
    end

    it 'skips deleted tenants during iteration' do
      described_class.find_by(host: 'example.org').update!(creation_finalized_at: nil)
      {
        'tenant1.example.com' => 'active',
        'tenant2.example.com' => 'demo'
      }.each do |host, lifecycle|
        create(:tenant, host: host, lifecycle: lifecycle, creation_finalized_at: Time.zone.now)
      end
      collected_hosts = []
      expect do
        described_class.safe_switch_each do |tenant|
          described_class.find_by(host: 'tenant2.example.com').destroy!
          collected_hosts << tenant.host
        end
      end.not_to raise_error
      expect(collected_hosts).to eq(%w[tenant1.example.com])
    end

    # Ranking reads a table out of every schema in the scope, so a tenant that could not be ranked
    # used to abort the run before it visited anyone.
    it 'skips a tenant whose schema is missing rather than failing the whole run' do
      described_class.find_by(host: 'example.org').update!(creation_finalized_at: nil)
      create(:tenant, host: 'tenant1.example.com', creation_finalized_at: Time.zone.now)
      schemaless = create(:tenant, host: 'tenant2.example.com', creation_finalized_at: Time.zone.now)
      Apartment::Tenant.drop(schemaless.schema_name)
      collected_hosts = []

      described_class.safe_switch_each { |tenant| collected_hosts << tenant.host }

      expect(collected_hosts).to eq(%w[tenant1.example.com])
    end

    it 'visits a tenant whose configuration is missing last rather than failing the whole run' do
      described_class.find_by(host: 'example.org').update!(creation_finalized_at: nil)
      create(:tenant, host: 'tenant1.example.com', lifecycle: 'active', creation_finalized_at: Time.zone.now)
      configless = create(:tenant, host: 'tenant2.example.com', creation_finalized_at: Time.zone.now)
      configless.switch { AppConfiguration.instance.delete }
      collected_hosts = []

      described_class.safe_switch_each { |tenant| collected_hosts << tenant.host }

      expect(collected_hosts).to eq(%w[tenant1.example.com tenant2.example.com])
    end

    it 'limits the run to the given host' do
      create(:tenant, host: 'tenant1.example.com', creation_finalized_at: Time.zone.now)
      collected_hosts = []

      described_class.safe_switch_each(host: 'tenant1.example.com') { |tenant| collected_hosts << tenant.host }

      expect(collected_hosts).to eq(%w[tenant1.example.com])
    end

    it 'limits the run to the given hosts' do
      create(:tenant, host: 'tenant1.example.com', lifecycle: 'active', creation_finalized_at: Time.zone.now)
      create(:tenant, host: 'tenant2.example.com', lifecycle: 'demo', creation_finalized_at: Time.zone.now)
      collected_hosts = []

      described_class.safe_switch_each(host: %w[tenant1.example.com tenant2.example.com]) do |tenant|
        collected_hosts << tenant.host
      end

      expect(collected_hosts).to eq(%w[tenant1.example.com tenant2.example.com])
    end

    # The point of the parameter: narrowing to one tenant must not drop the protections the scope
    # carries, as passing a `scope` built around the host does.
    it 'still skips a host that the scope in play excludes' do
      create(:tenant, host: 'tenant1.example.com', creation_finalized_at: nil)
      collected_hosts = []

      described_class.safe_switch_each(host: 'tenant1.example.com') { |tenant| collected_hosts << tenant.host }

      expect(collected_hosts).to be_empty
    end

    it 'narrows an explicit scope rather than replacing it' do
      create(:tenant, host: 'tenant1.example.com', lifecycle: 'churned', creation_finalized_at: Time.zone.now)
      create(:tenant, host: 'tenant2.example.com', lifecycle: 'churned', creation_finalized_at: Time.zone.now)
      collected_hosts = []

      described_class.safe_switch_each(scope: described_class.with_lifecycle('churned'), host: 'tenant1.example.com') do |tenant|
        collected_hosts << tenant.host
      end

      expect(collected_hosts).to eq(%w[tenant1.example.com])
    end
  end
end
