# frozen_string_literal: true

module Analysis::Patches::Phase
  def self.included(base)
    base.class_eval do
      has_many :analyses, class_name: 'Analysis::Analysis', dependent: :destroy
      # The questions of a chat can belong to the project's analysis, which outlives the phase.
      has_many :analysis_chats, class_name: 'Analysis::Chat', dependent: :destroy
    end
  end
end
