# frozen_string_literal: true

class NotificationPolicy < ApplicationPolicy
  class Scope < ApplicationPolicy::Scope
    def resolve
      return scope.none if !user

      # Not about an input in the bin, as it is gone for now.
      scope
        .where(recipient_id: user.id)
        .where('notifications.idea_id IS NULL OR notifications.idea_id NOT IN (?)', Idea.deleted.select(:id))
    end
  end

  def mark_all_read?
    user
  end

  def mark_read?
    record.recipient_id == user.id
  end

  def show?
    record.recipient_id == user.id
  end
end
