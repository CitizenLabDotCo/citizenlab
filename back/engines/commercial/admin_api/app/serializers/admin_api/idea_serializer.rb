# frozen_string_literal: true

module AdminApi
  class IdeaSerializer < ActiveModel::Serializer
    attributes :id,
      :title_multiloc,
      :body_multiloc,
      :slug,
      :href,
      :published_at,
      :submitted_at,
      :project_id,
      :likes_count,
      :dislikes_count,
      :comments_count,
      :dislikes_enabled,
      :created_at,
      :updated_at

    def href
      Frontend::UrlService.new.model_to_url(object)
    end

    # Uses the latest started phase that has reactions, not the active one:
    # ideas stay listed after their phases end, and a later phase without
    # reactions (e.g. voting) or one that hasn't started says nothing about
    # the reactions the idea collected.
    def dislikes_enabled
      now = Time.zone.now
      phase = [*object.phases, object.creation_phase].compact
        .select { |p| p.start_at <= now && p.pmethod.supports_reacting? }
        .max_by(&:start_at)
      return false unless phase

      phase.pmethod.supports_reacting?('down') && phase.reacting_dislike_enabled
    end

    has_many :input_topics
    has_many :idea_images
    belongs_to :author

    class InputTopicSerializer < ActiveModel::Serializer
      attributes :id
    end

    class UserSerializer < ActiveModel::Serializer
      attributes :id
    end

    class IdeaImageSerializer < ActiveModel::Serializer
      attributes :id, :versions

      def versions
        object.image.versions.to_h { |k, v| [k.to_s, v.url] }
      end
    end
  end
end
