# frozen_string_literal: true

module Tasks
  module SingleUse
    module Services
      # Copies inputs into another phase (TAN-9211). Each copy keeps its status and gets one topic of
      # the destination project, the person in charge of that topic as assignee, the photos and
      # images, the official feedback, the comments and internal comments, and the author as a
      # follower. The originals are left as they are.
      #
      # `Ideas::CopyService` creates each copy and links it to its original, which is what tells a
      # rerun which inputs are already copied.
      #
      # One activity is logged per copy, `created`, under the author of the original, or under
      # `admin` when there is none left. Nothing listens to it. The other activities these records
      # could log (published, assigned, status changed, feedback or comment created) all notify or
      # email someone, so none of them is logged, and nobody hears about the copy as requested in
      # the ticket.
      class InputsCopier
        FEEDBACK_ATTRIBUTES = %w[body_multiloc author_multiloc user_id created_at updated_at].freeze
        INTERNAL_COMMENT_ATTRIBUTES = %w[author_id body publication_status created_at updated_at body_updated_at].freeze
        COMMENT_ATTRIBUTES = %w[
          author_id author_hash anonymous body_multiloc publication_status created_at updated_at body_updated_at
        ].freeze

        attr_reader :counts, :errors, :warnings, :failures

        # @param [ActiveRecord::Relation<Idea>] ideas
        #   The inputs to copy, including those an earlier run already copied.
        # @param [Phase] dest_phase
        #   The phase the copies go into.
        # @param [Hash{String => String}] topic_map
        #   Id of a source project topic => id of a destination project topic.
        # @param [Hash{String => String}] assignees
        #   Id of a destination project topic => id of the user in charge of it.
        # @param [User] admin
        #   Who the `created` activity of a copy is logged under when its original has no author.
        # @param [Boolean] dry_run
        #   Whether to only check and count, without writing anything.
        def initialize(ideas:, dest_phase:, topic_map:, assignees:, admin:, dry_run:)
          @ideas = ideas.includes(:input_topics)
          @dest_phase = dest_phase
          @topic_map = topic_map
          @assignees = assignees
          @admin = admin
          @dry_run = dry_run
          @counts = Hash.new(0)
          @errors = []
          @warnings = []
          @failures = []
        end

        def run
          todo = @ideas.where.not(id: IdeaRelation.where(idea: @dest_phase.ideas).select(:related_idea_id)).order(:created_at)
          counts[:in_scope] = @ideas.size
          counts[:already_copied] = counts[:in_scope] - todo.size

          check
          return self if errors.any?

          if @dry_run
            todo.each { |idea| count_one(idea) }
          else
            todo.each { |idea| copy_one(idea) }
            ParticipantsService.new.clear_project_participants_count_cache(@dest_phase.project)
          end

          self
        end

        private

        # Everything that would make a copy wrong stops the run before anything is written; the rest
        # is only worth a look.
        def check
          errors << 'The admin to log the activities under is missing or is not an admin.' unless @admin&.admin?

          @ideas.each do |idea|
            topic_ids = idea.input_topics.map(&:id)
            if topic_ids.size != 1
              errors << "Input #{idea.id} has #{topic_ids.size} topics, expected 1."
            elsif !@topic_map.key?(topic_ids.first)
              errors << "Input #{idea.id} has topic #{topic_ids.first}, which is not mapped."
            end
          end

          # Nothing else checks that an input's topic belongs to its project.
          target_ids = @topic_map.values.uniq
          foreign = target_ids - InputTopic.where(id: target_ids, project: @dest_phase.project).pluck(:id)
          errors << "Mapped topics not in the destination project: #{foreign.join(', ')}." if foreign.any?

          unassigned = target_ids - @assignees.keys
          errors << "Mapped topics without an assignee: #{unassigned.join(', ')}." if unassigned.any?

          check_assignees(@assignees.slice(*target_ids).values.uniq)
          warn_about
        end

        def check_assignees(user_ids)
          users = User.where(id: user_ids).index_by(&:id)
          user_ids.each do |user_id|
            user = users[user_id]
            if user.nil?
              errors << "Assignee #{user_id} does not exist."
            elsif !UserRoleService.new.can_moderate_project?(@dest_phase.project, user)
              errors << "Assignee #{user_id} (#{user.email}) cannot moderate the destination project."
            end
          end
        end

        def warn_about
          with_files = @ideas.joins(:idea_files).distinct.pluck(:id)
          warnings << "#{with_files.size} inputs have attachments, which are not copied: #{with_files.join(', ')}." if with_files.any?

          max_length = body_max_length
          @ideas.each do |idea|
            longest = (idea.body_multiloc || {}).values.map { |body| SanitizationService.new.strip_to_plain_text(body).to_s.length }.max.to_i
            next unless max_length && longest > max_length

            warnings << "Input #{idea.id} has a description of #{longest} characters (the form accepts #{max_length})."
          end

          titles = @ideas.to_h { |idea| [title_key(idea), idea.id] }
          @dest_phase.ideas.each do |idea|
            source_id = titles[title_key(idea)]
            next if source_id.nil? || IdeaRelation.exists?(idea: idea, related_idea_id: source_id)

            warnings << "Input #{idea.id} of the destination has the same title as #{source_id}: entered again by hand?"
          end

          warnings << 'Webhooks are enabled: they will receive the created activities.' if Webhooks::Subscription.any_enabled?
        end

        # The limit the destination form puts on the description, if any.
        def body_max_length
          form = @dest_phase.pmethod.custom_form
          IdeaCustomFieldsService.new(form).all_fields.find { |field| field.code == 'body_multiloc' }&.max_characters
        end

        def title_key(idea)
          idea.title_multiloc.values.map { |title| title.to_s.downcase.squish }.sort
        end

        # One transaction per input: a failure leaves no copy behind, so a rerun tries that input again.
        def copy_one(idea)
          topic_id = @topic_map.fetch(idea.input_topics.first.id)
          done = Hash.new(0)

          Idea.transaction do
            summary = Ideas::CopyService.new.copy([idea], @dest_phase, nil)
            raise summary.errors.fetch(idea.id) if summary.errors.any?

            copy = IdeaRelation.find_by!(related_idea: idea, idea: @dest_phase.ideas).idea
            copy.ideas_input_topics.create!(input_topic_id: topic_id)
            copy_images(idea, copy, done)
            copy_official_feedback(idea, copy, done)
            done[:comments] += copy_thread(idea.comments, copy.comments, COMMENT_ATTRIBUTES)
            done[:internal_comments] += copy_thread(idea.internal_comments, copy.internal_comments, INTERNAL_COMMENT_ATTRIBUTES)
            copy.update!(idea_status: idea.idea_status, assignee_id: @assignees.fetch(topic_id))
            if idea.author && !idea.anonymous?
              Follower.find_or_create_by!(followable: copy, user: idea.author)
              done[:followers] += 1
            end
            # Last, as the records created above touch the copy.
            copy.update_columns(created_at: idea.created_at, updated_at: idea.updated_at)
            # Jobs are rows of the same database, so the activity is queued only if the copy commits.
            LogActivityJob.perform_later(copy, 'created', idea.author || @admin, Time.zone.now.to_i)
          end

          counts[:copied] += 1
          done.each { |key, count| counts[key] += count }
        rescue StandardError => e
          counts[:failed] += 1
          failures << "Input #{idea.id}: #{e.class}: #{e.message}"
        end

        # The images are downloaded again, so the copy owns its files. The images of the description
        # keep their reference, so its HTML stays as it is: each input shows its own images first.
        def copy_images(idea, copy, done)
          idea.idea_images.each do |image|
            IdeaImage.create!(idea: copy, remote_image_url: image.image_url, ordering: image.ordering)
            done[:images] += 1
          end
          idea.text_images.each do |image|
            TextImage.create!(
              imageable: copy, imageable_field: image.imageable_field, text_reference: image.text_reference, remote_image_url: image.image_url
            )
            done[:text_images] += 1
          end
        end

        def copy_official_feedback(idea, copy, done)
          idea.official_feedbacks.order(:created_at).each do |feedback|
            copy.official_feedbacks.create!(feedback.attributes.slice(*FEEDBACK_ATTRIBUTES))
            done[:official_feedbacks] += 1
          end
        end

        # By `lft`, a parent comes before its replies, so each reply can point to its parent's copy.
        # Creating a reply touches its parent, so the dates are put back once the thread is complete.
        def copy_thread(originals, copies, attributes)
          copied = {}
          pairs = originals.order(:lft).map do |comment|
            copied[comment.id] = copies.create!(comment.attributes.slice(*attributes).merge('parent_id' => copied[comment.parent_id]&.id))
            [comment, copied[comment.id]]
          end
          pairs.each { |comment, copy| copy.update_column(:updated_at, comment.updated_at) }
          pairs.size
        end

        # The dry run counts what would be copied, and tries each download without saving.
        def count_one(idea)
          counts[:to_copy] += 1
          counts[:images] += idea.idea_images.size
          counts[:text_images] += idea.text_images.size
          counts[:official_feedbacks] += idea.official_feedbacks.size
          counts[:comments] += idea.comments.size
          counts[:internal_comments] += idea.internal_comments.size
          counts[:followers] += 1 if idea.author && !idea.anonymous?

          # Built from the id: passing the input itself would add each new image to the collection
          # being read, which then never ends.
          images = idea.idea_images.map { |image| IdeaImage.new(idea_id: idea.id, remote_image_url: image.image_url) }
          images += idea.text_images.map do |image|
            TextImage.new(imageable_type: 'Idea', imageable_id: idea.id, remote_image_url: image.image_url)
          end
          images.reject(&:valid?).each do |image|
            warnings << "Input #{idea.id}: cannot download #{image.class.name} (#{image.errors.full_messages.join(', ')})."
          end
        end
      end
    end
  end
end
