# frozen_string_literal: true

# Reading the Impact stats figures. Headless: they count only what any visitor may see,
# so anyone may read them. Whether a visitor may see the project, folder or space asked
# for is checked in ImpactStatsService, which finds the scope with no user, whoever asks.
# The themed_widgets feature gate is in the controller.
class ImpactStatsPolicy < ApplicationPolicy
  def show?
    true
  end
end
