# frozen_string_literal: true

require 'rails_helper'

# `/admin_api/v2` has no scopes: a caller in the registry can call each route.
# So each controller must get the token checks of the base controller.
describe AdminApi::V2::BaseController do
  before(:all) { Rails.autoloaders.main.eager_load_namespace(AdminApi::V2) } # rubocop:disable RSpec/BeforeAfterAll

  let(:base) { described_class }
  let(:controllers) do
    AdminApi::V2.constants.map { |name| AdminApi::V2.const_get(name) }
      .select { |const| const.is_a?(Class) && const < AbstractController::Base }
  end

  def callbacks(controller)
    controller._process_action_callbacks.map(&:filter)
  end

  it 'finds the controllers' do
    expect(controllers).to include(base, AdminApi::V2::TenantsController)
  end

  it 'has no controller that skips the token checks of the base controller' do
    expect(controllers - [base]).to all(be < base)
    expect(controllers.map { |controller| callbacks(controller) })
      .to all(include(:no_store, :verify_service_token, :switch_to_tenant_of_token))
    expect(base.ancestors).not_to include(AdminApi::AdminApiController)
    expect(base.superclass).to eq ActionController::API
  end

  it 'has no public method on the base controller that can become an action' do
    expect(base.action_methods).to be_empty
  end
end
