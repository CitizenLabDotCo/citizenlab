# frozen_string_literal: true

require 'rails_helper'

describe MultiTenancy::SentryUrlFilter do
  describe '.filter' do
    it 'hides long numbers in a URL' do
      expect(described_class.filter('GET https://api.example.com/person/1234567890')).to eq 'GET https://api.example.com/person/[Filtered]'
      expect(described_class.filter('https://api.example.com/85.07.30-033.28/check')).to eq 'https://api.example.com/[Filtered]/check'
      expect(described_class.filter('https://api.example.com/v1?nr=123456-7890')).to eq 'https://api.example.com/v1?nr=[Filtered]'
    end

    it 'keeps other parts of a URL' do
      url = 'https://api.example.com:8443/v2/projects/7f1c1f0e-1234-4a5b-9c3d-123456789012/pages/42'
      expect(described_class.filter(url)).to eq url
    end

    it 'keeps an IP address' do
      expect(described_class.filter('http://192.168.100.25:9000/pdf')).to eq 'http://192.168.100.25:9000/pdf'
    end

    it 'keeps values that are not a URL' do
      expect(described_class.filter('1234567890')).to eq '1234567890'
      expect(described_class.filter(200)).to eq 200
      expect(described_class.filter(nil)).to be_nil
    end
  end

  describe '.filter_breadcrumb' do
    it 'filters the URL in the data' do
      breadcrumb = Sentry::Breadcrumb.new(data: { status: 200, method: 'GET', url: 'https://api.example.com/1234567890' })

      expect(described_class.filter_breadcrumb(breadcrumb).data)
        .to eq(status: 200, method: 'GET', url: 'https://api.example.com/[Filtered]')
    end

    it 'accepts a breadcrumb without data' do
      expect { described_class.filter_breadcrumb(Sentry::Breadcrumb.new(message: 'test')) }.not_to raise_error
    end
  end

  describe '.filter_transaction' do
    it 'filters the description and the data of the spans' do
      span = { description: 'GET https://api.example.com/1234567890', data: { 'url' => 'https://api.example.com/1234567890' } }
      event = Struct.new(:spans).new([span, { description: nil, data: {} }])

      described_class.filter_transaction(event)

      expect(event.spans.first).to eq(
        description: 'GET https://api.example.com/[Filtered]', data: { 'url' => 'https://api.example.com/[Filtered]' }
      )
    end
  end
end
