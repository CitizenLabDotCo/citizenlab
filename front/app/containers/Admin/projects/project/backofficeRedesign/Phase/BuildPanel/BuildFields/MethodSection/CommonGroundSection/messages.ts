import { defineMessages } from 'react-intl';

export default defineMessages({
  statementsSection: {
    id: 'app.containers.Admin.projects.project.statementsSection',
    defaultMessage: 'Statements',
  },
  importStatements: {
    id: 'app.containers.Admin.projects.project.importStatements',
    defaultMessage: 'Import',
  },
  importProjectLabel: {
    id: 'app.containers.Admin.projects.project.importProjectLabel',
    defaultMessage: 'Project',
  },
  importPhaseLabel: {
    id: 'app.containers.Admin.projects.project.importPhaseLabel',
    defaultMessage: 'Phase',
  },
  importingStatements: {
    id: 'app.containers.Admin.projects.project.importingStatements',
    defaultMessage: 'Importing {done}/{total}',
  },
  importStatementsDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.CommonGroundSection.importStatementsDescription',
    defaultMessage: 'Create a new set of statements from a past project',
  },
  noOfStatementsToImport: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.CommonGroundSection.noOfStatementsToImport',
    defaultMessage:
      '{count, plural, =0 {0 statements} one {1 statement} other {# statements}} will be imported from the selected project and phase. The import runs in the background, and the statements appear in Manage once it is complete.',
  },
});
