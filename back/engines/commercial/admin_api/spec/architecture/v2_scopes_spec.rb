# frozen_string_literal: true

require 'rails_helper'

# Each action of `/admin_api/v2` must declare the scope that a caller needs.
# An action with no scope is a route that each caller in the registry can use,
# or a route that nobody can use. This spec fails before that reaches a cluster.
describe AdminApi::V2::BaseController, '.scope' do
  before(:all) { Rails.autoloaders.main.eager_load_namespace(AdminApi::V2) } # rubocop:disable RSpec/BeforeAfterAll

  let(:base) { described_class }
  let(:controllers) do
    AdminApi::V2.constants.map { |name| AdminApi::V2.const_get(name) }
      .select { |const| const.is_a?(Class) && const < AbstractController::Base }
  end
  let(:routes) { AdminApi::Engine.routes.routes.select { |route| route.path.spec.to_s.start_with?('/v2') } }

  def unscoped_actions(controller)
    controller.action_methods.to_a - controller.action_scopes.keys
  end

  it 'finds the controllers and the routes' do
    expect(controllers).to include(base, AdminApi::V2::LinksController)
    expect(routes.map { |route| route.defaults.values_at(:controller, :action) }).to include(%w[admin_api/v2/links show])
  end

  it 'has no controller that skips the token checks of the base controller' do
    expect(controllers - [base]).to all(be < base)
    expect(base.ancestors).not_to include(AdminApi::AdminApiController)
    expect(base.superclass).to eq ActionController::API
  end

  it 'has no action without a scope' do
    without_scope = controllers.flat_map do |controller|
      unscoped_actions(controller).map { |action| "#{controller.name}##{action}" }
    end

    expect(without_scope).to be_empty
  end

  it 'has no route to an action without a scope' do
    to_controller, to_other = routes.partition { |route| route.defaults[:controller] }

    without_scope = to_controller.reject do |route|
      controller = "#{route.defaults[:controller]}_controller".camelize.constantize
      controller < base && controller.action_scopes.key?(route.defaults[:action])
    end
    expect(without_scope.map { |route| route.path.spec.to_s }).to be_empty

    # The one route with no controller is the fallback that answers 404.
    expect(to_other.map(&:name)).to eq %w[v2_not_found]
  end

  it 'has no public method on the base controller that can become an action' do
    expect(base.action_methods).to be_empty
  end

  it 'fails for a controller with an action that declares no scope' do
    allow(AdminApi::V2::LinksController).to receive(:action_scopes).and_return({})

    expect(unscoped_actions(AdminApi::V2::LinksController)).to eq %w[show]
  end

  it 'keeps the scopes of a controller away from the base and from other controllers' do
    controller = Class.new(base) { scope :other, only: %i[index create] }

    expect(controller.action_scopes).to eq('index' => 'other', 'create' => 'other')
    expect(base.action_scopes).to be_empty
    expect(AdminApi::V2::LinksController.action_scopes).to eq('show' => 'link')
  end
end
