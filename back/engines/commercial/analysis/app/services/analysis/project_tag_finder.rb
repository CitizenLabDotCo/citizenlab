# frozen_string_literal: true

module Analysis
  # The project tag that tags made by AI go onto: the project's tag of the same
  # name, whether residents see it or not, or else a new internal tag. Taggings
  # made by AI stay hidden from residents either way, so reusing a public tag
  # changes nothing they see.
  class ProjectTagFinder
    def initialize(project)
      @project = project
    end

    # Returns the tag and whether it was :reused or :created.
    def find_or_create(name)
      name = name.to_s.strip
      existing = find(name)
      existing ? [existing, :reused] : [create!(name), :created]
    end

    private

    # Matched on any of the tag's titles, ignoring case and surrounding spaces:
    # an analysis tag has a name, not a locale. Only top-level tags: a tagging
    # on a child tag removes the input's tagging on its parent, which may be
    # one a person set.
    def find(name)
      @project.input_topics.roots.find do |topic|
        topic.title_multiloc.values.any? { |title| title.to_s.strip.casecmp?(name) }
      end
    end

    # Internal: a manager shows it to residents.
    def create!(name)
      locale = AppConfiguration.instance.settings('core', 'locales').first
      @project.input_topics.create!(title_multiloc: { locale => name }, description_multiloc: {}, internal: true)
    end
  end
end
