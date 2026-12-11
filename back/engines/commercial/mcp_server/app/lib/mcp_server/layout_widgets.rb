# frozen_string_literal: true

# LLM-facing documentation for project page layout widgets. The machine-readable rules
# these docs describe live in content_builder (ContentBuilder::Craftjs::WidgetSpecs and
# ContentBuilder::ProjectPageLayoutService); specs assert docs and rules cannot drift.
#
# The custom.title values embed FE react-intl message ids. They are display-only
# metadata for the editor sidebar; stale ids degrade gracefully to the defaultMessage.
class McpServer::LayoutWidgets
  BODY_WIDGET = ContentBuilder::ProjectPageLayoutService::BODY_WIDGET

  # Suggested replacement per legacy node type, used in error messages.
  LEGACY_ALTERNATIVES = {
    'RichTextMultiloc' => 'use TextMultiloc for rich text',
    'ProjectDescriptionSection' => "put the content directly in the #{BODY_WIDGET} node",
    'EventsWidget' => 'use EventsList'
  }.freeze

  # WidgetSpecs widgets deliberately not advertised as insertable: structural
  # containers, legacy-only presets and the legacy node types. A spec asserts
  # DOCS + this list + the page scaffold covers WidgetSpecs exactly.
  UNDOCUMENTED_WIDGETS = (%w[
    Container
    Box
    ImageTextCards
    InfoWithAccordions
  ] + ContentBuilder::Craftjs::WidgetSpecs::LEGACY_WIDGETS).freeze

  DOCS = {
    'TextMultiloc' => <<~DOC,
      TextMultiloc — rich text. props: {"text":{"<locale>":"<p>html</p> or <h2>html</h2>"}}
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.textMultiloc","defaultMessage":"Text"}}
    DOC
    'ButtonMultiloc' => <<~DOC,
      ButtonMultiloc — link button. props: {"text":{"<locale>":"label"},"url":"https://...","type":"primary"|"secondary-outlined","alignment":"left"|"center"|"right"|"fullWidth"}
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.buttonMultiloc","defaultMessage":"Button"}}
    DOC
    'ImageMultiloc' => <<~DOC,
      ImageMultiloc — image. props: {"image":{"imageUrl":"<public url>"},"alt":{"<locale>":"alt text"}}
        For existing images keep the "dataCode" key exactly as returned by get_project_layout.
        For new images pass only "imageUrl" (a public URL); the backend imports it.
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.imageMultiloc","defaultMessage":"Image"}}
    DOC
    'IframeMultiloc' => <<~DOC,
      IframeMultiloc — embed. props: {"url":"https://...","height":500,"hasError":false,"title":{"<locale>":"accessibility title"},"embedMode":"fixed"|"aspectRatio","aspectRatio":"16:9"|"4:3"|"3:4"|"1:1"|"custom"}
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.url","defaultMessage":"Embed"}}
    DOC
    'AccordionMultiloc' => <<~DOC,
      AccordionMultiloc — collapsible section. props: {"title":{"<locale>":"plain title"},"openByDefault":false}
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.accordionMultiloc","defaultMessage":"Accordion"},"hasChildren":true}
        IMPORTANT: the accordion body is NOT a prop. It must be a Container node wired through
        linkedNodes: {"accordion-content":"<container-id>"} — same Container pattern as columns —
        with the body content (e.g. a TextMultiloc) as the Container's child. An accordion
        without this container renders empty.
    DOC
    'WhiteSpace' => <<~DOC,
      WhiteSpace — vertical spacing. props: {"size":"small"|"medium"|"large","withDivider":false}
        custom: {"title":{"id":"app.containers.AdminPage.ProjectDescription.whiteSpace","defaultMessage":"White space"}}
    DOC
    'ThemedDivider' => <<~DOC,
      ThemedDivider — a decorative break between two sections, one of the themed widgets. props: {}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedDivider.dividerTitle","defaultMessage":"Divider"}}
        It has no settings. It is drawn in the platform's widget theme (friendly, calm or
        civic), which is one setting for the whole platform, not a prop: send no theme, colour
        or size. The page spaces it from its neighbours itself, so put no WhiteSpace next to it.
        Use it instead of a WhiteSpace with withDivider when the page already holds widgets whose
        name starts with Themed, or the user asks for one. Creating one needs the 'themed_widgets'
        feature; one already on the page can be moved or deleted without it.
    DOC
    'ThemedImpactStats' => <<~DOC,
      ThemedImpactStats — two to four of the platform's headline figures with a heading, one of
        the themed widgets.
        props: {"eyebrowMultiloc":{...},"titleMultiloc":{...},"titleHighlightMultiloc":{...},
        "footnoteMultiloc":{...},"colorScheme":"light"|"soft"|"dark"|"accent",
        "stats":[{"figure":"participants","labelMultiloc":{...},"sublineMultiloc":{...}},
        {"figure":"inputs_accepted","labelMultiloc":{...}}]}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedImpactStats.impactStatsTitle","defaultMessage":"Impact stats"}}
        Every multiloc is optional. titleHighlightMultiloc is the title's last words,
        highlighted in the theme's style (a marker, full colour or italics).
        figure is one of: participants, ideas, survey_responses, comments, online_votes,
        offline_votes, events_held, event_registrations, projects_open, projects_finished,
        inputs_accepted, inputs_with_official_response. Each figure at most once; they are
        drawn in that order, whatever order is sent. Numbers cannot be typed. A label left out
        falls back to the figure's name.
        The figures always count the whole platform, on every page, and are counted again
        every few minutes. A widget whose figures cannot be shown renders nothing for
        visitors. It is drawn in the platform's widget theme, as ThemedDivider is: send no
        theme or size. colorScheme picks one of four colour combinations, all made from the
        platform's Branding colours: light, soft, dark (a dark panel) or accent (the secondary
        colour). Leave it out unless the user asks for one: the widget then takes its theme's
        default and follows a theme change. Send no other colour. Creating one needs the
        'themed_widgets' feature.
    DOC
    'ThemedYouSaidWeDid' => <<~DOC,
      ThemedYouSaidWeDid — what residents said next to what the city did about it, one of the
        themed widgets.
        props: {"titleMultiloc":{...},"titleHighlightMultiloc":{...},
        "responseLabelMultiloc":{...},"colorScheme":"light"|"soft"|"dark"|"accent",
        "pairs":[{"id":"<any unique string>","quoteMultiloc":{...},"whoMultiloc":{...},
        "responseMultiloc":{...}}]}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedYouSaidWeDid.youSaidWeDidTitle","defaultMessage":"You said, we did"}}
        One to four pairs; more are not drawn. quoteMultiloc is what was said, whoMultiloc who
        said it, responseMultiloc what the city did. responseLabelMultiloc is the label shown
        above every response, such as "The city responded". Every multiloc is optional; a pair
        with neither a quote nor a response is not drawn. titleHighlightMultiloc is the
        title's last words, highlighted in the theme's style. Drawn in the platform's widget
        theme, as ThemedDivider is: send no theme or size. colorScheme as for
        ThemedImpactStats. Creating one needs the 'themed_widgets' feature.
    DOC
    'ThemedHowItWorks' => <<~DOC,
      ThemedHowItWorks — three numbered steps explaining how taking part works, one of the
        themed widgets.
        props: {"eyebrowMultiloc":{...},"titleMultiloc":{...},"titleHighlightMultiloc":{...},
        "colorScheme":"light"|"soft"|"dark"|"accent",
        "steps":[{"id":"<any unique string>","titleMultiloc":{...},"textMultiloc":{...}}]}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedHowItWorks.howItWorksTitle","defaultMessage":"How it works"}}
        Exactly three steps; more are not drawn. They are numbered by the widget, so put no
        numbers in the texts. Every multiloc is optional; a step with neither a title nor a
        text is not drawn. titleHighlightMultiloc is the title's last words, highlighted in
        the theme's style. Drawn in the platform's widget theme, as ThemedDivider is: send no
        theme or size. colorScheme as for ThemedImpactStats. Creating one needs the
        'themed_widgets' feature.
    DOC
    'ThemedFaq' => <<~DOC,
      ThemedFaq — questions and their answers, each opened and closed by the visitor, one of
        the themed widgets.
        props: {"eyebrowMultiloc":{...},"titleMultiloc":{...},"titleHighlightMultiloc":{...},
        "colorScheme":"light"|"soft"|"dark"|"accent",
        "questions":[{"id":"<any unique string>","questionMultiloc":{...},"answerMultiloc":{...}}]}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedFaq.faqTitle","defaultMessage":"FAQ"}}
        Two to eight questions; more are not drawn. Answers are plain text: no HTML, no links.
        A question without text is not drawn. Every other multiloc is optional.
        titleHighlightMultiloc is the title's last words, highlighted in the theme's style.
        Drawn in the platform's widget theme, as ThemedDivider is: send no theme or size.
        colorScheme as for ThemedImpactStats. Creating one needs the 'themed_widgets' feature.
    DOC
    'ThemedStoryOfTheMonth' => <<~DOC,
      ThemedStoryOfTheMonth — one resident's quote and what changed because of it, one of the
        themed widgets.
        props: {"eyebrowMultiloc":{...},"quoteMultiloc":{...},"whoMultiloc":{...},
        "changeLabelMultiloc":{...},"changeMultiloc":{...},"linkLabelMultiloc":{...},
        "linkUrl":"https://...","colorScheme":"light"|"soft"|"dark"|"accent"}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedStoryOfTheMonth.storyOfTheMonthTitle","defaultMessage":"Story of the month"}}
        quoteMultiloc is what was said, with its quotation marks; whoMultiloc who said it.
        changeLabelMultiloc is the label above changeMultiloc, such as "What changed". The
        button shows only with both linkLabelMultiloc and a linkUrl that starts with
        https://, http:// or mailto:; any other linkUrl is not drawn. Every field is
        optional, but the widget shows nothing without a quote or a change. Drawn in the
        platform's widget theme, as ThemedDivider is: send no theme or size. colorScheme as
        for ThemedImpactStats. Creating one needs the 'themed_widgets' feature.
    DOC
    'ThemedWaysToParticipate' => <<~DOC,
      ThemedWaysToParticipate — an index of ways to take part, each item a link, one of the
        themed widgets.
        props: {"eyebrowMultiloc":{...},"titleMultiloc":{...},"titleHighlightMultiloc":{...},
        "colorScheme":"light"|"soft"|"dark"|"accent",
        "ways":[{"id":"<any unique string>","titleMultiloc":{...},"textMultiloc":{...},
        "url":"https://..."}]}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedWaysToParticipate.waysToParticipateTitle","defaultMessage":"Ways to participate"}}
        Three to six ways; more are not drawn. They are numbered by the widget, so put no
        numbers in the texts. A way without a title is not drawn. A way is a link only when
        its url starts with https://, http:// or mailto:. titleHighlightMultiloc is the
        title's last words, highlighted in the theme's style. Drawn in the platform's widget
        theme, as ThemedDivider is: send no theme or size. colorScheme as for
        ThemedImpactStats. Creating one needs the 'themed_widgets' feature.
    DOC
    'ThemedCityAmbitions' => <<~DOC,
      ThemedCityAmbitions — the city's commitments and how far each has got, one of the
        themed widgets.
        props: {"eyebrowMultiloc":{...},"titleMultiloc":{...},"titleHighlightMultiloc":{...},
        "introMultiloc":{...},"footnoteMultiloc":{...},
        "colorScheme":"light"|"soft"|"dark"|"accent",
        "ambitions":[{"id":"<any unique string>","titleMultiloc":{...},
        "descriptionMultiloc":{...},"statusMultiloc":{...},"progress":48}]}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedCityAmbitions.cityAmbitionsTitle","defaultMessage":"City ambitions"}}
        Three to five commitments; more are not drawn. progress is a whole percentage from 0
        to 100, typed by an admin (other values are clamped). statusMultiloc is free text,
        such as "On track". A commitment without a title is not drawn. titleHighlightMultiloc
        is the title's last words, highlighted in the theme's style. Drawn in the platform's
        widget theme, as ThemedDivider is: send no theme or size. colorScheme as for
        ThemedImpactStats. Creating one needs the 'themed_widgets' feature.
    DOC
    'ThemedLeaderLetter' => <<~DOC,
      ThemedLeaderLetter — a letter from a leader, such as the mayor, with their photo, one of
        the themed widgets.
        props: {"image":{"imageUrl":"<public url>"},"alt":{...},"captionMultiloc":{...},
        "eyebrowMultiloc":{...},"letterMultiloc":{...},"secondParagraphMultiloc":{...},
        "nameMultiloc":{...},"roleMultiloc":{...},"colorScheme":"light"|"soft"|"dark"|"accent"}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedLeaderLetter.leaderLetterTitle","defaultMessage":"A word from a leader: letter"}}
        Images as for ImageMultiloc: keep "dataCode" for an existing image, pass only
        "imageUrl" for a new one; "image":null for none, and the photo is left out. alt
        describes the photo. letterMultiloc is plain text drawn large as the opening; the
        widget shows nothing without it. secondParagraphMultiloc is body text. Every other
        field is optional. Drawn in the platform's widget theme, as ThemedDivider is: send no
        theme or size. colorScheme as for ThemedImpactStats. Creating one needs the
        'themed_widgets' feature.
    DOC
    'ThemedLeaderPortrait' => <<~DOC,
      ThemedLeaderPortrait — a leader's portrait with a quote, one of the themed widgets.
        props: {"image":{"imageUrl":"<public url>"},"alt":{...},"captionMultiloc":{...},
        "eyebrowMultiloc":{...},"quoteMultiloc":{...},"nameMultiloc":{...},"roleMultiloc":{...},
        "paragraphMultiloc":{...},"linkLabelMultiloc":{...},"linkUrl":"https://...",
        "colorScheme":"light"|"soft"|"dark"|"accent"}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedLeaderPortrait.leaderPortraitTitle","defaultMessage":"A word from a leader: portrait"}}
        Images as for ThemedLeaderLetter: "image":null for none, and the photo is left out.
        quoteMultiloc is plain text; the widget shows nothing without it. Every other field is
        optional. The button shows only with both linkLabelMultiloc and a linkUrl that is an
        http(s) or mailto address. Drawn in the platform's widget theme, as ThemedDivider is:
        send no theme or size. colorScheme as for ThemedImpactStats. Creating one needs the
        'themed_widgets' feature.
    DOC
    'ThemedClosingSoon' => <<~DOC,
      ThemedClosingSoon — a project open to participation, with how long it stays open and a
        button to it, one of the themed widgets.
        props: {"labelMultiloc":{...},"projectId":"<project id>","textMultiloc":{...},
        "buttonLabelMultiloc":{...},"colorScheme":"light"|"soft"|"dark"|"accent"}
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.closingSoonTitle","defaultMessage":"Closing soon"}}
        Leave projectId out to show the platform's soonest closing open project. The widget is
        hidden from residents when no project is open, or when the chosen one is not open or
        not visible to them. The title, time left and link come from the project; an empty
        buttonLabelMultiloc uses the project's own call to action. Every field is optional.
        Drawn in the platform's widget theme, as ThemedDivider is: send no theme or size.
        colorScheme as for ThemedImpactStats. Creating one needs the 'themed_widgets' feature.
    DOC
    'AboutBox' => <<~DOC,
      AboutBox — project participation box (the actions a visitor can take). props: {"hideParticipationAvatars":false,"hiddenOptionIds":["<phase id>"],"collapsedButtonTitleMultiloc":{"<locale>":"label"}}
        All optional; collapsedButtonTitleMultiloc labels the button shown when several options collapse.
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.participationBox","defaultMessage":"Participation Box"},"noPointerEvents":true}
    DOC
    'FileAttachment' => <<~DOC,
      FileAttachment — downloadable file. props: {"fileId":"<Files::File id>"}
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.fileAttachment","defaultMessage":"File attachment"}}
    DOC
    'PageLink' => <<~DOC,
      PageLink — link to one of the project's static pages, shown as a titled row. props: {"pageId":"<CustomPage id>"}
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.projectPageLink","defaultMessage":"Project Page Link"},"noPointerEvents":true}
        No tool here lists static pages, so only reuse a pageId already in this layout or one
        the user gives you — never invent one. A pageId that resolves to nothing renders nothing.
    DOC
    'TwoColumn' => <<~DOC,
      TwoColumn — two side-by-side columns. props: {"columnLayout":"1-1"|"2-1"|"1-2"}
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.twoColumnLayout","defaultMessage":"2 column"},"hasChildren":true}
        Columns are separate Container nodes wired through linkedNodes (NOT through nodes):
        linkedNodes: {"left":"<container-id>","right":"<container-id>"}
        Each column Container: {"type":{"resolvedName":"Container"},"isCanvas":true,"props":{},"custom":{},"parent":"<twocolumn-id>","hidden":false,"displayName":"Container","nodes":["<content ids>"],"linkedNodes":{}}
        Content nodes inside a column have parent = the Container's id.
    DOC
    'ThreeColumn' => <<~DOC,
      ThreeColumn — three columns, same Container pattern with slots "column1", "column2", "column3". props: {}
        custom: {"title":{"id":"app.containers.admin.ContentBuilder.threeColumnLayout","defaultMessage":"3 column"},"hasChildren":true}
    DOC
    'HtmlBlockMultiloc' => <<~DOC,
      HtmlBlockMultiloc — raw HTML block (sanitized server-side; scripts/forms are stripped). props: {"html":{"<locale>":"<full html>"}}
        custom: {"title":{"id":"app.containers.admin.content_builder.html_block.label","defaultMessage":"HTML block"}}
        Only for content the other widgets cannot express; prefer TextMultiloc for text.
    DOC
    'PhasesWidget' => <<~DOC,
      PhasesWidget — the project's phase timeline plus the input feed of the current phase.
        props: {"sectionBackground":"colored"|"white"}
        custom: {"title":{"id":"app.components.ProjectPageBuilder.Widgets.phasesWidgetTitle","defaultMessage":"Phases"},"noPointerEvents":true}
        Renders entirely from the project's phases, which are managed with create_phase/update_phase.
        Keep one on the page unless the project has no participation at all. sectionBackground
        defaults to "colored" as a direct child of ProjectPageBody, "white" when nested deeper.
        It paints a full-width band, so alternate it with the plain content around it rather than
        stacking two "colored" bands together.
    DOC
    'EventsList' => <<~DOC,
      EventsList — the project's upcoming and past events.
        props: {"source":"currentProject","timeFilters":["upcoming","past"],"limit":"all"}
        Missing props are filled in with these values; any other source is refused.
        custom: {"title":{"id":"app.components.admin.ContentBuilder.Widgets.Events.eventsListTitle","defaultMessage":"Events"},"noPointerEvents":true}
        Renders entirely from the project's events (create them with create_event); it renders
        nothing when there are none. Renders on white; it has no background setting.
    DOC
    'ExtraSurveysWidget' => <<~DOC
      ExtraSurveysWidget — call to action for one spotlight survey, which runs alongside the
      timeline. Named "Spotlight surveys" in the UI; the node name is kept for stored layouts.
        props: {"surveyPhaseId":"<phase id>","buttonFormat":"button"|"card","buttonStyle":"primary"|"secondary-outlined","buttonText":{"<locale>":"label"}}
        custom: {"title":{"id":"app.components.ProjectPageBuilder.Widgets.extraSurveysWidgetTitle2","defaultMessage":"Spotlight surveys"},"noPointerEvents":true}
        surveyPhaseId must be a phase with placement_type "standalone" and participation_method
        "native_survey" (list_phases). "card" shows title, dates and status; "button" is just the
        button. Defaults: buttonFormat "card", buttonStyle "primary".
    DOC
  }.freeze

  FORMAT_RULES = <<~RULES
    # Project page craftjs_json format

    The layout is a flat JSON object mapping node-id to node. Children hang off canvases
    via `nodes` (ordered) and named `linkedNodes` slots. Every node has exactly these keys:
    {"type":{"resolvedName":"<Widget>"},"isCanvas":false,"props":{...},"displayName":"<Widget>","custom":{...},"parent":"<parent-id>","hidden":false,"nodes":[],"linkedNodes":{}}

    ## Page scaffold (fixed — never add, move, delete or edit these nodes)

    Every project page contains exactly one node of each scaffold type, in this tree:
    ROOT (ProjectPageRoot) → ProjectBanner (header image), ProjectTitle, #{BODY_WIDGET}.

    - The one scaffold change allowed is sending the #{BODY_WIDGET} node itself with an
      updated `nodes` array, to add, remove or reorder the page's top-level content.
      Everything else about that node — `parent`, `custom`, `props` — must come back
      exactly as get_project_layout returned it; only `nodes` may change. Keep every id
      you still want on the page: dropping one detaches the node instead of deleting it,
      and the update is rejected. Use delete_node_ids to remove things.
    - The project title and header image are project attributes, not layout content: change
      them with the update_project tool (title_multiloc / remote_header_bg_url). The
      ProjectTitle/ProjectBanner widgets render from the project record.

    ## Page content (yours to arrange)

    - ALL your content lives inside the #{BODY_WIDGET} node.
    - PhasesWidget, EventsList and ExtraSurveysWidget are ordinary widgets: reorder, nest,
      remove or leave them out like any other.
    - Three node types are legacy: a RichTextMultiloc holding a migrated description, a
      ProjectDescriptionSection wrapping the content of a page saved before the builder was
      unlocked, and an EventsWidget, which EventsList replaced. Edit them in place or delete
      them, but creating new ones is rejected.
    - Ignore any custom.locked marker on a stored node — this document is what may be edited.
  RULES

  # Format rules plus docs for just the given widgets, to keep validation-error
  # responses small. (reference_for(DOCS.keys) is the full cheatsheet.)
  def self.reference_for(widget_names)
    [FORMAT_RULES, *DOCS.values_at(*widget_names.uniq).compact].join("\n")
  end
end
