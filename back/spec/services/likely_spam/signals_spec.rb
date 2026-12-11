# frozen_string_literal: true

require 'rails_helper'

describe LikelySpam::Signals do
  describe '.gibberish?' do
    where(:text, :gibberish) do
      [
        ['sdfghjkl', true],
        ['asdkjhasd lkjasd', true],
        ['Hellooooooo', true],
        ['xvbnmqwrtzp', true],
        ['The park needs more benches', false],
        ['Strengths', false],
        ['ok', false],
        ['Мост через реку нужен', false],
        ["#{'Please plant more trees along the river and near the school. ' * 2}sdfghjkl", false]
      ]
    end

    with_them do
      it { expect(described_class.gibberish?(text)).to be gibberish }
    end
  end

  describe '.mostly_links?' do
    where(:text, :links) do
      [
        ['https://spam.example.com/cheap-watches', true],
        ['Look: www.spam.example.com', true],
        ['Buy now https://a.example.com/x https://b.example.com/y https://c.example.com/z', true],
        ['More trees would help, like they did here: https://example.com/trees', false],
        ['More trees would help the air quality', false]
      ]
    end

    with_them do
      it { expect(described_class.mostly_links?(text)).to be links }
    end
  end

  describe '.reasons' do
    it 'lists every signal the input shows' do
      expect(described_class.reasons('https://spam.example.com', duplicate: true, burst: true))
        .to eq %w[duplicate burst links]
    end

    it 'is empty for a normal input' do
      expect(described_class.reasons('More benches in the park', duplicate: false, burst: false)).to be_empty
    end
  end
end
