# frozen_string_literal: true

class XlsxService
  # Converts this hash array:
  #   [{'name' => 'Ron', 'size' => 'xl'), {'name' => 'John', 'age' => 35}]
  # into this xlsx:
  # | name  | size | age |
  # | Ron   | xl   |     |
  # | John  |      | 35  |
  def hash_array_to_xlsx(hash_array)
    headers = hash_array.flat_map(&:keys).uniq

    pa = Axlsx::Package.new
    wb = pa.workbook

    wb.styles do |s|
      wb.add_worksheet do |sheet|
        sheet.add_row remove_duplicate_header_suffix(headers), style: header_style(s)
        hash_array.each do |hash|
          sheet.add_row(headers.map { |header| hash[header] })
        end
      end
    end

    pa.to_stream
  end

  # Converts this xlsx:
  # | name  | size | age |
  # | Ron   | xl   |     |
  # | John  |      | 35  |
  # into this hash array:
  #   [{'name' => 'Ron', 'size' => 'xl'), {'name' => 'John', 'age' => 35}]
  def xlsx_to_hash_array(xlsx, include_empty_cells: false, rich_text_columns: [])
    workbook = RubyXL::Parser.parse_buffer(xlsx)
    worksheet = workbook.worksheets[0]
    rich_text_column_set = rich_text_columns.to_set
    worksheet.drop(1).map do |row|
      xlsx_utils = Export::Xlsx::Utils.new
      (row&.cells || []).compact.filter_map do |cell|
        if cell.value || include_empty_cells
          raw_column_header = worksheet[0][cell.column]&.value
          column_header = xlsx_utils.add_duplicate_column_name_suffix(raw_column_header)
          value = if rich_text_column_set.include?(raw_column_header)
            rich_text_cell_html(cell, workbook) || cell.value
          else
            cell.value
          end
          [column_header, value]
        end
      end.to_h
    end
  end

  def xlsx_from_rows(rows, sheetname: 'sheet 1')
    header, *rows = rows

    instances = rows.map { |row| header.zip(row).to_h }
    columns = header.map do |colname|
      { header: colname, f: ->(item) { item[colname] } }
    end

    generate_xlsx(sheetname, columns, instances)
  end

  def xlsx_from_columns(columns, sheetname: 'sheet 1')
    header = columns.keys
    rows = columns.values.transpose
    xlsx_from_rows([header, *rows], sheetname: sheetname)
  end

  def generate_xlsx(sheetname, columns, instances, reject_duplicate_columns: true)
    columns = columns.uniq { |c| c[:header] } if reject_duplicate_columns
    pa = Axlsx::Package.new
    generate_sheet pa.workbook, sheetname, columns, instances, reject_duplicate_columns: reject_duplicate_columns
    pa.to_stream
  end

  def generate_sheet(workbook, sheetname, columns, instances, reject_duplicate_columns: true)
    sheetname = utils.sanitize_sheetname sheetname
    columns = columns.uniq { |c| c[:header] } if reject_duplicate_columns
    workbook.styles do |s|
      workbook.add_worksheet(name: sheetname) do |sheet|
        header = columns.pluck(:header)
        column_widths = columns.pluck(:width)
        sheet.column_widths(*column_widths)
        sheet.add_row header, style: header_style(s)
        instances.each do |instance|
          row = columns.map do |c|
            value = c[:f].call instance
            if c[:skip_sanitization]
              value
            else
              utils.escape_formula value.to_s
            end
          end
          sheet.add_row row
        end
        hyperlink_indexes = columns.each_index.select do |idx|
          columns[idx][:hyperlink]
        end
        utils.add_hyperlinks sheet, hyperlink_indexes
      end
    end
  end

  def generate_time_stats_xlsx(serie, name)
    columns = [
      { header: 'date',   f: ->(item) { item[0] } },
      { header: 'amount', f: ->(item) { item[1] } }
    ]
    generate_xlsx name, columns, serie
  end

  def generate_res_stats_xlsx(serie, resource_name, grouped_by)
    grouped_by_id = "#{grouped_by}_id"
    columns = [
      { header: grouped_by,    f: ->(item) { item[grouped_by] } },
      { header: grouped_by_id, f: ->(item) { item[grouped_by_id] } },
      { header: resource_name, f: ->(item) { item[resource_name] } }
    ]
    generate_xlsx "#{resource_name}_by_#{grouped_by}", columns, serie
  end

  def generate_users_xlsx(users, view_private_attributes: false)
    url_service = Frontend::UrlService.new
    columns = [
      { header: 'id', f: ->(u) { u.id }, skip_sanitization: true },
      { header: 'email', f: ->(u) { u.email } },
      { header: 'first_name', f: ->(u) { u.first_name } },
      { header: 'last_name', f: ->(u) { u.last_name } },
      { header: 'profile_page', f: ->(u) { url_service.model_to_url(u) }, skip_sanitization: true }, # Not hyperlinked, as significantly faster without this style
      { header: 'created_at', f: ->(u) { u.created_at }, skip_sanitization: true },
      { header: 'registration_completed_at', f: ->(u) { u.registration_completed_at }, skip_sanitization: true },
      { header: 'invite_status', f: ->(u) { u.invite_status }, skip_sanitization: true },
      *id_method_columns,
      *user_custom_field_columns(:itself)
    ]
    columns.reject! { |c| %w[id email first_name last_name].include?(c[:header]) } unless view_private_attributes

    generate_xlsx 'Users', columns, users
  end

  def generate_idea_xlsx_columns(_ideas, view_private_attributes: false, with_tags: false, with_cosponsors: false)
    get_attachments_urls = lambda do |i|
      i.attached_files.map { |f| f.content.url } + i.idea_files.map { |f| f.file.url }
    end

    columns = [
      { header: 'id',                   f: ->(i) { i.id }, skip_sanitization: true },
      { header: 'title',                f: ->(i) { utils.multiloc_with_fallback_locale(i, :title_multiloc) } },
      { header: 'description',          f: ->(i) { utils.multiloc_with_fallback_locale(i, :body_multiloc) }, width: 10 },
      { header: 'author_name',          f: ->(i) { format_author_name i } },
      { header: 'author_email',         f: ->(i) { i.author&.email } },
      { header: 'author_id',            f: ->(i) { i.author_id } },
      { header: 'proposed_budget',      f: ->(i) { i.proposed_budget },                                                    skip_sanitization: true },
      { header: 'published_at',         f: ->(i) { i.published_at },                                                       skip_sanitization: true },
      { header: 'submitted_at',         f: ->(i) { i.submitted_at },                                                       skip_sanitization: true },
      { header: 'comments',             f: ->(i) { i.comments_count },                                                     skip_sanitization: true },
      { header: 'likes',                f: ->(i) { i.likes_count }, skip_sanitization: true },
      { header: 'dislikes',             f: ->(i) { i.dislikes_count }, skip_sanitization: true },
      { header: 'unsure',               f: ->(i) { i.neutral_reactions_count }, skip_sanitization: true },
      { header: 'url',                  f: ->(i) { Frontend::UrlService.new.model_to_url(i) }, skip_sanitization: true, hyperlink: true },
      { header: 'project',              f: ->(i) { multiloc_service.t(i&.project&.title_multiloc) } },
      { header: 'topics',               f: ->(i) { i.input_topics.map { |t| multiloc_service.t(t.title_multiloc) }.join(',') } },
      { header: 'status',               f: ->(i) { multiloc_service.t(i&.idea_status&.title_multiloc) } },
      { header: 'assignee',             f: ->(i) { i.assignee&.full_name } },
      { header: 'assignee_email',       f: ->(i) { i.assignee&.email } },
      { header: 'latitude',             f: ->(i) { i.location_point&.coordinates&.last },                                  skip_sanitization: true },
      { header: 'longitude',            f: ->(i) { i.location_point&.coordinates&.first },                                 skip_sanitization: true },
      { header: 'location_description', f: ->(i) { i.location_description } },
      { header: 'attachments',          f: ->(i) { get_attachments_urls.call(i).join("\n") }, skip_sanitization: true, width: 2 }
    ]

    if with_cosponsors
      columns.push(
        { header: 'cosponsors', f: ->(i) { i.cosponsors.map(&:full_name).join(', ') }, skip_sanitization: true }
      )
    end

    columns.concat user_custom_field_columns(:author)
    columns.reject! { |c| %w[author_name author_email assignee assignee_email author_id].include?(c[:header]) } unless view_private_attributes
    columns
  end

  def generate_ideas_xlsx(ideas, view_private_attributes: false, with_tags: false, with_cosponsors: false)
    columns = generate_idea_xlsx_columns(ideas, view_private_attributes: view_private_attributes, with_tags:, with_cosponsors:)
    if view_private_attributes
      columns.concat participation_location_columns_for(ideas, &:project_id)
      columns.concat participation_device_columns_for(ideas, &:project_id)
    end

    generate_xlsx 'Ideas', columns, ideas
  end

  def generate_comments_xlsx(comments, view_private_attributes: false)
    columns = [
      { header: 'id',                 f: ->(c) { c.id }, skip_sanitization: true },
      { header: 'input',              f: ->(c) { multiloc_service.t(c.idea.title_multiloc) } },
      { header: 'input_id',           f: ->(c) { c.idea.id } },
      { header: 'comment',            f: ->(c) { utils.convert_to_text_long_lines(multiloc_service.t(c.body_multiloc)) }, width: 10 },
      { header: 'likes_count', f: ->(c) { c.likes_count }, skip_sanitization: true },
      { header: 'author_name',        f: ->(c) { format_author_name c } },
      { header: 'author_email',       f: ->(c) { c.author&.email } },
      { header: 'author_id',          f: ->(i) { i.author_id } },
      { header: 'created_at',         f: ->(c) { c.created_at },    skip_sanitization: true },
      { header: 'parent_comment_id',  f: ->(c) { c.parent_id },     skip_sanitization: true },
      { header: 'project',            f: ->(c) { multiloc_service.t(c.idea.project.title_multiloc) } }
    ]
    columns.concat user_custom_field_columns(:author)
    columns.reject! { |c| %w[author_name author_email author_id].include?(c[:header]) } unless view_private_attributes
    if view_private_attributes
      columns.concat participation_location_columns_for(comments) { |comment| comment.idea.project_id }
      columns.concat participation_device_columns_for(comments) { |comment| comment.idea.project_id }
    end
    generate_xlsx 'Comments', columns, comments
  end

  def generate_invites_xlsx(invites, view_private_attributes: false, view_token: ->(_invite) { false })
    columns = [
      { header: 'token',         f: ->(i) { i.token if view_token.call(i) }, skip_sanitization: true },
      { header: 'invite_status', f: ->(i) { i.invitee.invite_status }, skip_sanitization: true },
      { header: 'email',         f: ->(i) { i.invitee.email } },
      { header: 'first_name',    f: ->(i) { i.invitee.first_name } },
      { header: 'last_name',     f: ->(i) { i.invitee.last_name } },
      { header: 'locale',        f: ->(i) { i.invitee.locale }, skip_sanitization: true },
      { header: 'groups',        f: ->(i) { i.invitee.manual_groups.map { |g| multiloc_service.t(g.title_multiloc) }.join(',') }, skip_sanitization: true },
      { header: 'admin',         f: ->(i) { i.invitee.admin? }, skip_sanitization: true }
    ]
    columns.reject! { |c| c[:header] == 'email' } unless view_private_attributes
    generate_xlsx 'Invites', columns, invites
  end

  def user_custom_field_columns(record_to_user)
    # options keys are only unique in the scope of their field, namespacing to avoid collisions
    options = CustomFieldOption.all.index_by { |option| namespace(option.custom_field_id, option.key) }
    user_custom_fields = CustomField.registration.order(:ordering)

    fields_to_columns = map_user_custom_fields_to_columns(user_custom_fields)

    user_custom_fields&.map do |field|
      column_name = fields_to_columns[field.id]
      { header: column_name, f: value_getter_for_user_custom_field_columns(field, record_to_user, options) }
    end
  end

  # Where the participant was when they created each record (a comment,
  # basket, ...).
  def participation_location_columns
    ParticipationLocation::EXPORT_COLUMNS.map do |key, attribute|
      {
        header: I18n.t(key, scope: 'xlsx_export.column_headers'),
        f: ->(record) { record.participation_location_for_export(attribute) },
        # Formula escaping would turn negative coordinates into text.
        skip_sanitization: ParticipationLocation::NUMERIC_EXPORT_ATTRIBUTES.include?(attribute)
      }
    end
  end

  # The device each record (a comment, basket, ...) was created on.
  def participation_device_columns
    ParticipationDevice::EXPORT_COLUMNS.map do |key, attribute|
      {
        header: I18n.t(key, scope: 'xlsx_export.column_headers'),
        f: ->(record) { record.participation_device_for_export(attribute) }
      }
    end
  end

  # For exports spanning several projects: filled in only for the records of
  # projects whose exports include participant location.
  def participation_location_columns_for(records, &project_id_of)
    project_ids = ParticipationLocationService.exported_project_ids(records.map(&project_id_of).uniq)
    scope_columns_to_projects(participation_location_columns, :participation_location, records, project_ids, project_id_of)
  end

  # Same as participation_location_columns_for, for the device.
  def participation_device_columns_for(records, &project_id_of)
    project_ids = ParticipationDeviceService.exported_project_ids(records.map(&project_id_of).uniq)
    scope_columns_to_projects(participation_device_columns, :participation_device, records, project_ids, project_id_of)
  end

  def format_author_name(input)
    return input.author_name unless input.anonymous?

    I18n.t 'xlsx_export.anonymous'
  end

  private

  def scope_columns_to_projects(columns, association, records, project_ids, project_id_of)
    return [] if project_ids.empty?

    in_projects = ->(record) { project_ids.include?(project_id_of.call(record)) }
    ActiveRecord::Associations::Preloader.new(records: records.select(&in_projects), associations: association).call
    columns.map { |column| column.merge(f: ->(record) { column[:f].call(record) if in_projects.call(record) }) }
  end

  # Only platforms that configured SSO or verification methods have anything to report here.
  def id_method_columns
    id_methods = IdMethodService.new.configured_methods(AppConfiguration.instance)
    columns = []

    if id_methods.any?(&:authentication?)
      columns << { header: 'sso_methods', f: ->(u) { u.identities.map(&:provider).uniq.sort.join(', ') }, skip_sanitization: true }
    end

    if id_methods.any?(&:verification?)
      columns << { header: 'verifications', f: ->(u) { u.verifications.select(&:active?).map(&:method_name).uniq.sort.join(', ') }, skip_sanitization: true }
    end

    columns
  end

  def multiloc_service
    @multiloc_service ||= MultilocService.new app_configuration: AppConfiguration.instance
  end

  def title_multiloc_for(record, field, options)
    return unless record

    case (value = record.answer_for_key(field.key)&.value)
    when Array
      value.map do |key|
        multiloc_service.t(options[namespace(field.id, key)]&.title_multiloc)
      end.join(', ')
    when String
      multiloc_service.t(options[namespace(field.id, value)]&.title_multiloc)
    end
  end

  def value_getter_for_user_custom_field_columns(field, record_to_user, options)
    if field.supports_options? # field with options
      if field.domicile? # 'domicile' options are a special case
        options = field.ordered_transformed_options.index_by { |option| namespace(option.custom_field_id, option.key) }
      end

      lambda do |record|
        user = record.send(record_to_user)
        title_multiloc_for user, field, options
      end
    else # all other custom fields
      lambda do |record|
        user = record.send(record_to_user)
        user&.answer_for_key(field.key)&.value
      end
    end
  end

  def map_user_custom_fields_to_columns(user_custom_fields)
    fields_to_columns = {}

    user_custom_fields.group_by { |field| multiloc_service.t(field.title_multiloc) }.each do |title, fields|
      if fields.size == 1
        fields_to_columns[fields.first.id] = title
      else # add suffix to titles to distinguish between fields with same title
        fields.each_with_index { |field, i| fields_to_columns[field.id] = "#{title} (#{i + 1})" }
      end
    end

    fields_to_columns
  end

  def header_style(style)
    style.add_style b: true, alignment: { horizontal: :center, vertical: :top, wrap_text: true }
  end

  def namespace(field_id, option_key)
    "#{field_id}/#{option_key}"
  end

  # Remove any suffixes added for duplicate column names
  def remove_duplicate_header_suffix(headers)
    headers.map do |header|
      utils.remove_duplicate_column_name_suffix header
    end
  end

  def utils
    @utils ||= Export::Xlsx::Utils.new
  end

  # Returns an HTML string if the cell is backed by a shared string with
  # formatting runs (bold/italic/underline/strike). Returns nil for plain text cells.
  # NOTE: A run is the standard xlsx terminology for a formatted text segment inside a cell - containing <r> elements
  def rich_text_cell_html(cell, workbook)
    entry = case cell.datatype
    when RubyXL::DataType::SHARED_STRING
      workbook.shared_strings_container&.[](cell.raw_value.to_i)
    when 'inlineStr'
      cell.respond_to?(:is) ? cell.is : nil
    end

    return nil unless entry

    runs = entry.respond_to?(:r) ? entry.r : nil
    return nil if runs.blank?

    # If there are HTML tags in the cell, skip rich-text conversion
    # so we don't double-encode their tags — fall back to plain text.
    return nil if contains_html_tags?(entry.to_s)

    runs.map { |run| rich_text_run_to_html(run) }.join.presence
  end

  def contains_html_tags?(text)
    text.to_s.match?(%r{</?[a-zA-Z][^>]*>})
  end

  def rich_text_run_to_html(run)
    text_node = run.respond_to?(:t) ? run.t : nil
    raw_text = text_node.respond_to?(:value) ? text_node.value.to_s : text_node.to_s
    html = CGI.escapeHTML(raw_text).gsub("\n", '<br>')

    rpr = %i[r_pr rpr run_properties].filter_map { |m| run.send(m) if run.respond_to?(m) }.first
    return html unless rpr

    html = "<s>#{html}</s>" if rich_text_flag?(rpr, :strike)
    html = "<u>#{html}</u>" if rich_text_flag?(rpr, :u)
    html = "<em>#{html}</em>" if rich_text_flag?(rpr, :i)
    html = "<strong>#{html}</strong>" if rich_text_flag?(rpr, :b)
    html
  end

  def rich_text_flag?(rpr, name)
    return false unless rpr.respond_to?(name)

    value = rpr.public_send(name)
    return false if value.nil?
    return value.val != false if value.respond_to?(:val)

    !!value
  end
end

XlsxService.prepend(IdeaCustomFields::Patches::XlsxService)
XlsxService.prepend(BulkImportIdeas::Patches::XlsxService)
