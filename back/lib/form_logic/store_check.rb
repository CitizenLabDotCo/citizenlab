# frozen_string_literal: true

module FormLogic
  # Checks that a form's rows give respondents the same survey as the v1 logic in
  # `custom_fields.logic`, by comparing the programs compiled from both. Differences no walk can see are ignored: every
  # target that ends the walk (the end page, "end", an unknown or earlier page) counts as the
  # same, a missing target counts as the next page, and lists are compared as sets.
  module StoreCheck
    END_OF_WALK = :end_of_walk

    module_function

    # nil when they match, otherwise both programs in the compared form.
    def diff(form)
      fields = Store.stored_fields(form)
      from_stored = canonical(FormLogic.compile(fields, FormLogic.normalize(fields).logic), fields)
      from_rows = canonical(FormLogic.compile(fields, Store.read(form)), fields)
      from_stored == from_rows ? nil : { 'stored' => from_stored, 'rows' => from_rows }
    end

    def canonical(program, fields)
      end_page_ids = fields.select(&:form_end?).map(&:id)
      pages = program['pages']
      index = pages.each_with_index.to_h { |page, i| [page['id'], i] }
      target = lambda do |i, goto|
        target_index = goto.nil? ? i + 1 : index[goto]
        next END_OF_WALK if target_index.nil? || target_index <= i || target_index >= pages.size
        next END_OF_WALK if end_page_ids.include?(pages[target_index]['id'])

        pages[target_index]['id']
      end

      canonical_pages = pages.each_with_index.map do |page, i|
        result = page.slice('id', 'fields')
        jumps = Array(page['jumps']).map { |jump| { 'when' => sorted(jump['when']), 'goto' => target.call(i, jump['goto']) } }
        result['jumps'] = jumps if jumps.any?
        result['next'] = target.call(i, page['next']) if page.key?('next')
        result
      end
      # Display conditions are not in `custom_fields.logic` (Store.write_stored!).
      fields_section = (program['fields'] || {}).transform_values do |field|
        field.except('display').to_h { |key, value| [key, key == 'required' ? value : sorted(value)] }
      end
      { 'pages' => canonical_pages, 'fields' => fields_section }
    end

    def sorted(condition)
      return condition unless condition.is_a?(Hash)

      condition.to_h do |key, value|
        case key
        when 'all', 'any' then [key, value.map { |part| sorted(part) }]
        when 'not' then [key, sorted(value)]
        when 'value' then [key, value.is_a?(Array) ? value.sort_by(&:to_s) : value]
        else [key, value]
        end
      end
    end
  end
end
