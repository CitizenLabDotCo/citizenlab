# frozen_string_literal: true

require 'rails_helper'

describe MultiTenancy::SentryEventFilter do
  let(:client) { Sentry::Client.new(Sentry::Configuration.new.tap { |config| config.dsn = 'http://key@sentry.localdomain/1' }) }

  describe '.filter_event' do
    it 'hides long numbers in the messages of the error and its cause' do
      error = begin
        begin
          raise IOError, 'No answer for 0101901234'
        rescue IOError
          raise ArgumentError, 'Invalid number 0101901234'
        end
      rescue StandardError => e
        e
      end

      event = described_class.filter_event(client.event_from_exception(error))

      expect(event.exception.values.map(&:value))
        .to contain_exactly(start_with('No answer for [Filtered]'), start_with('Invalid number [Filtered]'))
    end

    it 'hides long numbers in a reported message' do
      event = described_class.filter_event(client.event_from_message('Unknown number 0101901234'))
      expect(event.message).to eq 'Unknown number [Filtered]'
    end

    it 'removes the arguments of jobs that do not log their arguments' do
      event = client.event_from_exception(StandardError.new('test'))
      event.extra = { active_job: 'CustomIdMethods::IdCardLookup::LoadIdCardsJob', arguments: [%w[aaa1 bbb2]], job_id: '1' }

      expect(described_class.filter_event(event).extra)
        .to eq(active_job: 'CustomIdMethods::IdCardLookup::LoadIdCardsJob', arguments: '[Filtered]', job_id: '1')
    end

    it 'keeps the arguments of other jobs' do
      extra = { active_job: 'LogActivityJob', arguments: ['changed'] }
      event = client.event_from_exception(StandardError.new('test'))
      event.extra = extra

      expect(described_class.filter_event(event).extra).to eq extra
    end
  end
end
