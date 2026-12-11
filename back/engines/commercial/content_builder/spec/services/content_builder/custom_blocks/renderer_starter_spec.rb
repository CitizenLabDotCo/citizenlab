# frozen_string_literal: true

require 'rails_helper'

describe ContentBuilder::CustomBlocks::RendererStarter do
  subject(:starter) { described_class.new(client: client, service_arn: service_arn, ecs: ecs) }

  let(:client) { instance_double(ContentBuilder::CustomBlocks::RendererClient, up?: false) }
  let(:service_arn) do
    'arn:aws:ecs:eu-central-1:389841910643:service/cl2-staging-custom-block-renderer/custom-block-renderer'
  end
  let(:ecs) { Aws::ECS::Client.new(stub_responses: true) }
  let(:desired_count) { 0 }

  before do
    ecs.stub_responses(:describe_services, services: [{ desired_count: desired_count }])
    stub_const("#{described_class}::POLL_SECONDS", 0)
  end

  def update_service_calls
    ecs.api_requests.select { |request| request[:operation_name] == :update_service }
  end

  it 'starts one task when none runs, and waits until the renderer answers' do
    ecs.stub_responses(:describe_services, [{ services: [{ desired_count: 0 }] }, { services: [{ desired_count: 1 }] }])
    allow(client).to receive(:up?).and_return(false, false, false, true)

    expect(starter.call).to be true
    expect(update_service_calls.size).to eq 1
    expect(update_service_calls.first[:params]).to eq(
      cluster: 'cl2-staging-custom-block-renderer', service: service_arn, desired_count: 1
    )
  end

  it 'does not call AWS when the renderer already answers' do
    allow(client).to receive(:up?).and_return(true)

    expect(starter.call).to be true
    expect(ecs.api_requests).to be_empty
  end

  # Right after the last task stopped, the idle alarm is still on and sets the count
  # back to the minimum, 0 outside office hours.
  it 'starts the task again when the count went back to zero while waiting' do
    ecs.stub_responses(
      :describe_services,
      [{ services: [{ desired_count: 0 }] }, { services: [{ desired_count: 0 }] }, { services: [{ desired_count: 1 }] }]
    )
    allow(client).to receive(:up?).and_return(false, false, false, true)

    expect(starter.call).to be true
    expect(update_service_calls.size).to eq 2
  end

  context 'when tasks are already on their way' do
    let(:desired_count) { 2 }

    it 'leaves the count alone and waits' do
      allow(client).to receive(:up?).and_return(false, true)

      expect(starter.call).to be true
      expect(update_service_calls).to be_empty
    end
  end

  it 'gives up when no task answers in time' do
    stub_const("#{described_class}::WAIT_SECONDS", 0)

    expect(starter.call).to be false
  end

  it 'reports an AWS error and carries on' do
    ecs.stub_responses(:update_service, 'AccessDeniedException')
    allow(ErrorReporter).to receive(:report)

    expect(starter.call).to be false
    expect(ErrorReporter).to have_received(:report).with(instance_of(Aws::ECS::Errors::AccessDeniedException))
  end

  context 'without a service to start, as in development' do
    let(:service_arn) { nil }

    it 'does nothing' do
      expect(starter.call).to be true
      expect(client).not_to have_received(:up?)
    end
  end
end
