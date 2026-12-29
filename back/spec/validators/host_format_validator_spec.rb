# frozen_string_literal: true

require 'rails_helper'

RSpec.describe HostFormatValidator do
  let(:model_class) do
    Class.new do
      include ActiveModel::Validations

      attr_accessor :host

      validates :host, host_format: true

      def self.name = 'HostModel'
    end
  end

  def valid?(host)
    model_class.new.tap { |model| model.host = host }.valid?
  end

  it 'accepts domain names and localhost' do
    hosts = %w[localhost example.org denkmee.stad-x.be demo.stg.govocal.com 3d.example.com xn--mnchen-3ya.de www.a.co.uk]
    expect(hosts.reject { |host| valid?(host) }).to be_empty
  end

  it 'refuses all other values' do
    hosts = [
      'nodots', 'Upper.example.com', 'under_score.example.com', 'with space.example.com', '.example.com',
      'example.com.', 'a..example.com', '-a.example.com', 'a-.example.com', "example.com\n", "x\ty.example.com",
      'user@example.com', 'a;b.example.com', "a'b.example.com", 'x.y";commit;select/**/1;--.z', 'example.com:80', 'example.com/a'
    ]
    expect(hosts.select { |host| valid?(host) }).to be_empty
  end
end
