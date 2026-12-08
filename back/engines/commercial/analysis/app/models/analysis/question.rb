# frozen_string_literal: true

# == Schema Information
#
# Table name: analysis_questions
#
#  id                 :uuid             not null, primary key
#  background_task_id :uuid             not null
#  question           :text
#  answer             :text
#  prompt             :text
#  q_and_a_method     :string           not null
#  accuracy           :float
#  created_at         :datetime         not null
#  updated_at         :datetime         not null
#  generated_at       :datetime
#  chat_id            :uuid
#  looked_for         :text
#  matched_count      :integer
#  follow_ups         :jsonb            not null
#  feedback           :string
#  listed_filters     :jsonb
#  quotes             :jsonb            not null
#
# Indexes
#
#  index_analysis_questions_on_background_task_id  (background_task_id)
#  index_analysis_questions_on_chat_id             (chat_id)
#
# Foreign Keys
#
#  fk_rails_...  (background_task_id => analysis_background_tasks.id)
#  fk_rails_...  (chat_id => analysis_chats.id) ON DELETE => nullify
#
module Analysis
  class Question < ::ApplicationRecord
    include Insightable
    include Files::FileAttachable

    # cited_llm: asked from the input manager (see CitedQuestionService).
    Q_AND_A_METHODS = %w[one_pass_llm bogus cited_llm]
    FEEDBACKS = %w[up down].freeze

    belongs_to :background_task, class_name: 'Analysis::QAndATask', dependent: :destroy
    # Set on questions asked from the input manager, as is `listed_filters`:
    # the list filters the question read its inputs with.
    belongs_to :chat, class_name: 'Analysis::Chat', optional: true, inverse_of: :questions
    has_many :activities, as: :item

    validates :q_and_a_method, inclusion: { in: Q_AND_A_METHODS }
    validates :accuracy, numericality: { in: 0..1 }, allow_blank: true
    validates :feedback, inclusion: { in: FEEDBACKS }, allow_nil: true

    def source_project
      insight.analysis.source_project
    end
  end
end
