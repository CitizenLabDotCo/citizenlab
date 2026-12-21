# frozen_string_literal: true

module DecidimImporter
  # Reads a directory of already-unzipped Decidim CSVs into an in-memory `rows_by_model` hash — the
  # sole input to {Importer}. It only traverses the directory layout and parses CSVs; turning those
  # rows into a tenant template is {Importer}'s job.
  #
  # Globs use `--` separators, but `*` absorbs the extra dash of newer exports' `NN---name` triple-dash
  # naming and matches the empty string, so the numeric `NN---` prefix is optional too. Several CSVs
  # carry no foreign-key column — the directory *is* the association — so their rows are stamped with
  # their owning process (`decidim_participatory_process`) and, inside a component, that component
  # (`decidim_component`).
  #
  # Both participatory processes and assemblies become Go Vocal projects, read through the same code
  # (see {CONTAINERS}) since they share the container layout (container CSV + attachment/collection/
  # category sidecars + a `NN---components/` subtree). Assemblies have no Decidim process group, so their
  # project rows are stamped with the synthetic {ASSEMBLIES_FOLDER_UID} and one "Assemblies" folder is
  # injected for them to nest under.
  #
  # rubocop:disable Metrics/ModuleLength -- one cohesive traversal unit (the whole export's directory
  # layout); the CSV globs, component-type tables and per-container/-budget readers belong together.
  module ExportReader
    # Single-file CSVs at the export root, by model.
    FILE_PATTERNS = {
      organization: '*--organization.csv',
      users: '*--users.csv',
      scopes: '*--scopes.csv',
      folders: '*participatory-processes/*--participatory-process-groups.csv'
    }.freeze

    # One directory per process under `NN---participatory-processes/`, holding the process CSV and
    # per-component subdirectories.
    PROCESS_DIR_GLOB = '*participatory-processes/*'
    PROCESS_FILE_GLOB = '*--participatory-process.csv'
    # Assemblies live under `NN---assemblies/`, one directory each, holding an `NN---assembly.csv` and
    # the same sidecars/components subtree as a process.
    ASSEMBLY_DIR_GLOB = '*assemblies/*'
    ASSEMBLY_FILE_GLOB = '*--assembly.csv'
    # Synthetic folder that gathers every imported assembly (assemblies have no Decidim process group).
    ASSEMBLIES_FOLDER_UID = 'decidim_importer-assemblies-folder'
    ASSEMBLIES_FOLDER_TITLE = 'Assemblies'

    # Each process's `NN---components/` folder holds one subdir per component, named
    # `NN---decidim--component--N---<type>` (type = trailing path segment). Proposals, surveys, pages and
    # accountability are consumed; other types are recorded only for skip-logging.
    COMPONENT_DIR_GLOB = '*components/*'
    COMPONENT_FILE_GLOB = '*--component.csv'
    PROPOSALS_COMPONENT = 'proposals'
    SURVEYS_COMPONENT = 'surveys'
    PAGES_COMPONENT = 'pages'
    ACCOUNTABILITY_COMPONENT = 'accountability'
    BUDGETS_COMPONENT = 'budgets'
    MEETINGS_COMPONENT = 'meetings'
    BLOGS_COMPONENT = 'blogs'
    DEBATES_COMPONENT = 'debates'

    # A budgets component nests one directory per budget (`NN---decidim--budgets--budget--N/`) holding
    # the budget CSV plus its projects/orders/followers — unlike other components' flat sidecars.
    BUDGET_DIR_GLOB = '*budgets--budget--*'
    BUDGET_FILE_GLOB = '*--budget.csv'

    # A meetings component likewise nests one directory per meeting (`NN---decidim--meetings--meeting--N/`)
    # holding the meeting CSV plus its attachments (and comments/followers we don't consume).
    MEETING_DIR_GLOB = '*meetings--meeting--*'
    MEETING_FILE_GLOB = '*--meeting.csv'

    # The two container kinds read into the `:projects` stream. `project_stamp` is merged onto each
    # container's project rows: assemblies get the synthetic Assemblies group (routing them into that
    # folder), processes keep whatever `participatory_process_group` their CSV carries.
    CONTAINERS = [
      { dir_glob: PROCESS_DIR_GLOB, file_glob: PROCESS_FILE_GLOB, project_stamp: {} },
      { dir_glob: ASSEMBLY_DIR_GLOB, file_glob: ASSEMBLY_FILE_GLOB,
        project_stamp: { 'participatory_process_group' => ASSEMBLIES_FOLDER_UID } }
    ].freeze

    # The sibling CSVs read for each consumed component type, as `type => [[glob, acc-key], ...]`. Budgets
    # and meetings instead nest per-record subdirectories (see {#read_budgets}/{#read_meetings}); other
    # types (awesome_iframe, …) have no consumed sidecar — only their manifest is recorded. A proposals or
    # blogs component's `*--attachments.csv` (per proposal or post) differs from the container-level one
    # read by {#read_container}.
    COMPONENT_SIDECARS = {
      # `comment{s,}-votes` matches both the usual `comments-votes.csv` and the singular `comment-votes.csv`
      # variant some exports emit (identical columns) — otherwise the singular file is silently skipped.
      PROPOSALS_COMPONENT => [['*--proposals.csv', :proposals], ['*--proposal-states.csv', :proposal_states],
        ['*--comments.csv', :comments],
        ['*--comment{s,}-votes.csv', :comment_votes], ['*--followers.csv', :followers],
        ['*--endorsements.csv', :endorsements], ['*--attachments.csv', :proposal_attachments],
        ['*--proposal-notes.csv', :proposal_notes], ['*--proposal-votes.csv', :proposal_votes]],
      SURVEYS_COMPONENT => [['*--answers.csv', :survey_answers]],
      ACCOUNTABILITY_COMPONENT => [['*--statuses.csv', :accountability_statuses], ['*--results.csv', :results]],
      BLOGS_COMPONENT => [['*--posts.csv', :blog_posts], ['*--attachments.csv', :blog_post_attachments]],
      # Debates → ideas in an ideation phase; their comments/followers reuse the shared streams (identical
      # columns to proposals'), so the existing extractors handle them once a debate is registered as an idea.
      DEBATES_COMPONENT => [['*--debates.csv', :debates], ['*--comments.csv', :comments],
        ['*--followers.csv', :followers]]
    }.freeze

    module_function

    # Parses the export at `path` (the directory directly containing the CSVs) into a `rows_by_model`
    # hash — root single-file CSVs plus every process/assembly directory's rows. Empty models are omitted.
    # When assemblies were read, a synthetic "Assemblies" folder is added for them to nest under.
    def read(path)
      rows_by_model = FILE_PATTERNS.each_with_object({}) do |(model, pattern), acc|
        file = Dir.glob(File.join(path, pattern)).first
        acc[model] = CsvReader.read(file) if file
      end
      read_containers(path).each { |model, rows| rows_by_model[model] = rows if rows.any? }
      add_assemblies_folder!(rows_by_model)
      rows_by_model
    end

    # Reads every process and assembly directory, aggregating rows by model: container rows into
    # `:projects`, their attachments/collections/categories, and — from each container's components —
    # proposals, comments, followers, endorsements, results, budgets, blog posts (+ attachments), meetings
    # (+ attachments), and every component manifest into `:components` (which drives phase generation and
    # skip-logging).
    # Decidim steps are deliberately not read.
    def read_containers(root)
      acc = { projects: [], attachments: [], attachment_collections: [], categories: [], proposals: [],
              proposal_states: [], comments: [], comment_votes: [], followers: [], endorsements: [],
              proposal_attachments: [],
              proposal_notes: [], proposal_votes: [], results: [], accountability_statuses: [], components: [],
              survey_answers: [], budgets: [], budget_projects: [], orders: [], blog_posts: [], blog_post_attachments: [],
              meetings: [], meeting_attachments: [], debates: [], process_roles: [] }
      CONTAINERS.each do |container|
        container_dirs(root, container).each { |dir| read_container(dir, container, acc) }
      end
      acc
    end

    # Reads one process/assembly directory: its rows into `:projects` (stamped with `project_stamp`),
    # then its attachment/collection/category/user-role sidecars and component subtree (all stamped with
    # the container uid as `decidim_participatory_process`, so downstream extractors resolve the project
    # the same way for both kinds).
    def read_container(dir, container, acc)
      file = Dir.glob(File.join(dir, container[:file_glob])).first
      return unless file

      rows = CsvReader.read(file)
      acc[:projects].concat(stamp(rows, container[:project_stamp]))
      uid = rows.first&.fetch('uid', nil)
      columns = { 'decidim_participatory_process' => uid }

      read_into(dir, '*--attachments.csv', columns, acc, :attachments)
      read_into(dir, '*--attachment_collections.csv', columns, acc, :attachment_collections)
      read_into(dir, '*--categories.csv', columns, acc, :categories)
      # The per-process `NN---users.csv` lists the space's user roles (`uid,role`) — its `admin` rows
      # become project moderators. Stamped with the process uid, which the CSV itself doesn't carry.
      read_into(dir, '*--users.csv', columns, acc, :process_roles)
      read_components(dir, uid, acc)
    end

    # Injects the "Assemblies" folder into `:folders` when any assembly project was read (its rows carry
    # the synthetic {ASSEMBLIES_FOLDER_UID} group). {Extractors::FoldersExtractor} builds it and
    # {Extractors::ProjectsExtractor} nests the assembly projects under it via the same group mechanism
    # used for participatory-process groups.
    def add_assemblies_folder!(rows_by_model)
      grouped = (rows_by_model[:projects] || []).any? do |row|
        row['participatory_process_group'] == ASSEMBLIES_FOLDER_UID
      end
      return unless grouped

      folder = { 'uid' => ASSEMBLIES_FOLDER_UID, 'title' => ASSEMBLIES_FOLDER_TITLE }
      rows_by_model[:folders] = (rows_by_model[:folders] || []) + [folder]
    end

    # Walks a process's component directories, recording each manifest under `:components` and reading
    # each consumed type's data: flat sibling CSVs (proposals/accountability/blogs) plus the nested
    # per-record subtrees of budgets and meetings (all stamped with process + component uid).
    def read_components(process_dir, process_uid, acc)
      component_dirs(process_dir).each do |comp_dir|
        comp_file = Dir.glob(File.join(comp_dir, COMPONENT_FILE_GLOB)).first
        comp_row = comp_file && CsvReader.read(comp_file).first
        next unless comp_row

        type = component_type(comp_dir)
        acc[:components] << comp_row.merge('decidim_participatory_process' => process_uid, 'type' => type)
        columns = { 'decidim_participatory_process' => process_uid, 'decidim_component' => comp_row['uid'] }
        (COMPONENT_SIDECARS[type] || []).each { |glob, key| read_into(comp_dir, glob, columns, acc, key) }
        read_budgets(comp_dir, columns, acc) if type == BUDGETS_COMPONENT
        read_meetings(comp_dir, columns, acc) if type == MEETINGS_COMPONENT
      end
    end

    # A budgets component nests one directory per budget. Each budget's CSV goes to `:budgets` (its
    # `total_budget` sizes the voting phase), its projects to `:budget_projects` (→ ideas), its orders to
    # `:orders` (→ baskets), its followers to `:followers` (reusing the proposal-follow path, since a
    # budget project also becomes an idea). All stamped with the process + component uid.
    def read_budgets(comp_dir, columns, acc)
      Dir.glob(File.join(comp_dir, BUDGET_DIR_GLOB)).select { |path| File.directory?(path) }.each do |budget_dir|
        budget_file = Dir.glob(File.join(budget_dir, BUDGET_FILE_GLOB)).first
        budget_row = budget_file && CsvReader.read(budget_file).first
        next unless budget_row

        acc[:budgets] << budget_row.merge(columns)
        read_into(budget_dir, '*--projects.csv', columns, acc, :budget_projects)
        read_into(budget_dir, '*--orders.csv', columns, acc, :orders)
        read_into(budget_dir, '*--followers.csv', columns, acc, :followers)
      end
    end

    # A meetings component nests one directory per meeting. Each meeting's CSV goes to `:meetings`
    # (→ events) and its attachments to `:meeting_attachments` (→ event files, reusing the proposal-
    # attachment path). Its comments/followers/registration/poll sidecars have no event equivalent, so
    # they're left unread. All stamped with the process + component uid.
    def read_meetings(comp_dir, columns, acc)
      Dir.glob(File.join(comp_dir, MEETING_DIR_GLOB)).select { |path| File.directory?(path) }.each do |meeting_dir|
        meeting_file = Dir.glob(File.join(meeting_dir, MEETING_FILE_GLOB)).first
        meeting_row = meeting_file && CsvReader.read(meeting_file).first
        next unless meeting_row

        acc[:meetings] << meeting_row.merge(columns)
        read_into(meeting_dir, '*--attachments.csv', columns, acc, :meeting_attachments)
      end
    end

    # Reads the CSV matching `glob` in `comp_dir` (if present), stamps its rows and appends to `acc[key]`.
    def read_into(comp_dir, glob, columns, acc, key)
      file = Dir.glob(File.join(comp_dir, glob)).first
      acc[key].concat(stamp(CsvReader.read(file), columns)) if file
    end

    def stamp(rows, columns)
      rows.map { |row| row.merge(columns) }
    end

    # A container directory: any subdir matching the container's `dir_glob` that holds its container CSV
    # (robust to `NN---decidim--participatory-process--N` / `NN---decidim--assembly--N` naming).
    def container_dirs(root, container)
      Dir.glob(File.join(root, container[:dir_glob])).select do |path|
        File.directory?(path) && Dir.glob(File.join(path, container[:file_glob])).any?
      end
    end

    def component_dirs(process_dir)
      Dir.glob(File.join(process_dir, COMPONENT_DIR_GLOB)).select { |path| File.directory?(path) }
    end

    # The component type is the trailing `---<type>` segment of the directory name, e.g.
    # `01---decidim--component--21---proposals` → `proposals`.
    def component_type(comp_dir)
      File.basename(comp_dir).split('---').last
    end
  end
  # rubocop:enable Metrics/ModuleLength
end
