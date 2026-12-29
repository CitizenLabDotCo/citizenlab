# frozen_string_literal: true

require 'rails_helper'

describe IdMethods::Base do
  let(:method_class) do
    Class.new(described_class) do
      def config_parameters_schema
        {
          public_param: { type: 'string' },
          private_param: { type: 'string', private: true }
        }
      end
    end
  end

  describe '#config_parameters' do
    it 'returns the schema keys, in order' do
      expect(method_class.new.config_parameters).to eq %i[public_param private_param]
    end

    it 'is empty when the method has no schema' do
      expect(Class.new(described_class).new.config_parameters).to eq []
    end
  end

  describe '#public_config_parameters' do
    it 'returns the parameters whose schema is not marked private' do
      expect(method_class.new.public_config_parameters).to eq [:public_param]
    end
  end

  describe '#links_role_accounts_by_email?' do
    it 'is false for a method that residents can use' do
      expect(method_class.new.links_role_accounts_by_email?).to be false
    end

    it 'is true for a method that only employees can use' do
      employee_method_class = Class.new(described_class) do
        def employee_only?
          true
        end
      end

      expect(employee_method_class.new.links_role_accounts_by_email?).to be true
    end
  end
end
