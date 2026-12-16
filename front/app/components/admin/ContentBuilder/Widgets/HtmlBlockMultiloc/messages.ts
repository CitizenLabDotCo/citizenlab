import { defineMessages } from 'react-intl';

export default defineMessages({
  htmlBlockMultiloc: {
    id: 'app.containers.admin.content_builder.html_block.label',
    defaultMessage: 'HTML block',
  },
  htmlBlockCode: {
    id: 'app.containers.admin.content_builder.html_block.code',
    defaultMessage: 'HTML code',
  },
  htmlBlockCodeTooltip: {
    id: 'app.containers.admin.content_builder.html_block.code_tooltip',
    defaultMessage:
      'Paste the HTML you want to display on your page. Read our {supportArticle} to see which tags and attributes are supported.',
  },
  htmlBlockCodeTooltipLinkText: {
    id: 'app.containers.admin.content_builder.html_block.code_tooltip_link_text',
    defaultMessage: 'support article',
  },
  htmlBlockVariablesHint2: {
    id: 'app.containers.admin.content_builder.html_block.variables_hint_2',
    defaultMessage:
      "To show one of the platform's live figures in the text, write its variable, such as {example}.",
  },
  htmlBlockVariablesLink: {
    id: 'app.containers.admin.content_builder.html_block.variables_link',
    defaultMessage: 'See all variables',
  },
  variablesTitle: {
    id: 'app.containers.admin.content_builder.html_block.variables_title',
    defaultMessage: 'Live figures in the HTML block',
  },
  variablesIntro: {
    id: 'app.containers.admin.content_builder.html_block.variables_intro',
    defaultMessage:
      "Write a variable anywhere in the text of your HTML to show one of the platform's live figures in its place. For example: {example}",
  },
  variablesNoteVisible: {
    id: 'app.containers.admin.content_builder.html_block.variables_note_visible',
    defaultMessage:
      'Only projects every visitor can see are counted. A variable for a draft project, or for one not everyone can see, shows nothing.',
  },
  variablesScopesTitle: {
    id: 'app.containers.admin.content_builder.html_block.variables_scopes_title',
    defaultMessage: 'What the figures count',
  },
  variablesScopesIntro: {
    id: 'app.containers.admin.content_builder.html_block.variables_scopes_intro_2',
    defaultMessage:
      "Write the scope between {prefix} and the figure's name, followed by a dot. Without a scope, the figure is the whole platform's.",
  },
  variablesScopePlatform: {
    id: 'app.containers.admin.content_builder.html_block.variables_scope_platform',
    defaultMessage: 'The whole platform, on any page.',
  },
  variablesScopePage: {
    id: 'app.containers.admin.content_builder.html_block.variables_scope_page',
    defaultMessage:
      "The project or folder this page belongs to: a project's description page, one of its own pages, or a folder's description page. On other pages, such as the homepage, it shows nothing.",
  },
  variablesScopeProject: {
    id: 'app.containers.admin.content_builder.html_block.variables_scope_project',
    defaultMessage:
      "One project, on any page. The id is the long code in the address of the project's admin pages.",
  },
  variablesScopeFolder: {
    id: 'app.containers.admin.content_builder.html_block.variables_scope_folder',
    defaultMessage:
      "One folder, on any page. The id is the long code in the address of the folder's admin pages.",
  },
  variablesScopeSpace: {
    id: 'app.containers.admin.content_builder.html_block.variables_scope_space',
    defaultMessage:
      "One space, on any page. The id is the long code in the address of the space's admin pages.",
  },
  variablesFiguresTitle: {
    id: 'app.containers.admin.content_builder.html_block.variables_figures_title',
    defaultMessage: 'Figures',
  },
  variablesFiguresIntro: {
    id: 'app.containers.admin.content_builder.html_block.variables_figures_intro',
    defaultMessage: 'Each figure can be written with any of the scopes above.',
  },
  variablesNoteFreshness: {
    id: 'app.containers.admin.content_builder.html_block.variables_note_freshness',
    defaultMessage:
      "They are counted again every few minutes, and shown in the visitor's language format.",
  },
  variablesNoteTextOnly: {
    id: 'app.containers.admin.content_builder.html_block.variables_note_text_only',
    defaultMessage:
      'Use them in text only, not inside links, image addresses or styles.',
  },
  variablesNoteTypo: {
    id: 'app.containers.admin.content_builder.html_block.variables_note_typo',
    defaultMessage:
      'A misspelled variable is shown as you typed it, so check the page after saving.',
  },
  variablesNoteOff: {
    id: 'app.containers.admin.content_builder.html_block.variables_note_off',
    defaultMessage:
      'If Impact stats are switched off for the platform, the variables show nothing.',
  },
  variableParticipants: {
    id: 'app.containers.admin.content_builder.html_block.variable_participants',
    defaultMessage:
      'People who took part in a project. Admins and managers are included.',
  },
  variableIdeas: {
    id: 'app.containers.admin.content_builder.html_block.variable_ideas',
    defaultMessage: 'Published ideas and Common Ground statements.',
  },
  variableProposals: {
    id: 'app.containers.admin.content_builder.html_block.variable_proposals',
    defaultMessage: 'Published proposals.',
  },
  variableSurveyResponses: {
    id: 'app.containers.admin.content_builder.html_block.variable_survey_responses',
    defaultMessage: 'Survey responses.',
  },
  variableComments: {
    id: 'app.containers.admin.content_builder.html_block.variable_comments',
    defaultMessage: 'Published comments.',
  },
  variableOnlineVotes: {
    id: 'app.containers.admin.content_builder.html_block.variable_online_votes',
    defaultMessage:
      'Votes cast on the platform, in voting phases that have ended.',
  },
  variableOfflineVotes: {
    id: 'app.containers.admin.content_builder.html_block.variable_offline_votes',
    defaultMessage: 'Votes added by hand by managers, in all voting phases.',
  },
  variableEventsHeld: {
    id: 'app.containers.admin.content_builder.html_block.variable_events_held',
    defaultMessage: 'Events that have ended.',
  },
  variableEventRegistrations: {
    id: 'app.containers.admin.content_builder.html_block.variable_event_registrations',
    defaultMessage: 'Registrations for events.',
  },
  variableProjectsOpen: {
    id: 'app.containers.admin.content_builder.html_block.variable_projects_open',
    defaultMessage: 'Published projects that are not finished.',
  },
  variableProjectsFinished: {
    id: 'app.containers.admin.content_builder.html_block.variable_projects_finished',
    defaultMessage: 'Projects that are finished or archived.',
  },
  variableInputsAccepted: {
    id: 'app.containers.admin.content_builder.html_block.variable_inputs_accepted',
    defaultMessage: 'Ideas and proposals with the status Accepted.',
  },
  variableInputsWithOfficialResponse: {
    id: 'app.containers.admin.content_builder.html_block.variable_inputs_with_official_response',
    defaultMessage: 'Ideas and proposals with an official response.',
  },
  htmlBlockVariablesOff: {
    id: 'app.containers.admin.content_builder.html_block.variables_off',
    defaultMessage:
      'Impact stats are switched off on this platform, so the variables in this block show nothing.',
  },
  htmlBlockCodeTooltipLinkUrl: {
    id: 'app.containers.admin.content_builder.html_block.code_tooltip_link_url',
    defaultMessage:
      'https://support.govocal.com/en/articles/527598-customizing-project-descriptions-with-the-content-builder#h_bdf731893f',
  },
});
