# frozen_string_literal: true

module Analysis
  # The project tag that tags made by AI go onto. Those are for managers only,
  # so they never go onto a tag residents see: an internal tag of the same name
  # is reused, and a name taken by a public tag gets its own internal
  # "<name> (AI analysis)" tag, reused the next time.
  class InternalTagFinder
    def initialize(project)
      @project = project
    end

    # Returns the tag and how it was found: :merged into an internal tag of
    # the same name, :created, or :kept_separate from a public tag of the same
    # name.
    def find_or_create(name)
      existing = find(name)
      return [existing, :merged] if existing && !existing.publicly_visible?
      return [create!(name), :created] if !existing

      separate_name = "#{name} (AI analysis)"
      separate = find(separate_name)
      separate = nil if separate&.publicly_visible?
      [separate || create!(separate_name), :kept_separate]
    end

    private

    # Matched on any of the tag's titles: an analysis tag has a name, not a
    # locale. Only top-level tags, as when a manager adds a tag.
    def find(name)
      @project.input_topics.roots.find do |topic|
        topic.title_multiloc.values.any? { |title| title.to_s.casecmp?(name) }
      end
    end

    # Internal: a manager makes it public.
    def create!(name)
      locale = AppConfiguration.instance.settings('core', 'locales').first
      @project.input_topics.create!(title_multiloc: { locale => name }, description_multiloc: {}, internal: true)
    end
  end
end
