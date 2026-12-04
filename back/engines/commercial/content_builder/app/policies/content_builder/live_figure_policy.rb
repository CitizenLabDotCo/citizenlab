# frozen_string_literal: true

module ContentBuilder
  # Reading the live figures. Headless: the figures belong to no record. They count only
  # what any visitor may see (LiveFigures::ProjectSet), so anyone may read them. The
  # themed_widgets feature gate is in the controller.
  class LiveFigurePolicy < ApplicationPolicy
    def show?
      true
    end
  end
end
