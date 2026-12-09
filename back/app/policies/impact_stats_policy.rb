# frozen_string_literal: true

# Reading the Impact stats figures. Headless: they belong to no record, and count only
# what any visitor may see (ImpactStatsService), so anyone may read them. The
# themed_widgets feature gate is in the controller.
class ImpactStatsPolicy < ApplicationPolicy
  def show?
    true
  end
end
