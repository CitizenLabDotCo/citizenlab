import { randomEmail, randomString } from '../../support/commands';

describe('Redesigned project Share panel', () => {
  let projectId: string;
  let managerId: string;
  const managerFirstName = randomString();
  const managerLastName = randomString();
  const managerEmail = randomEmail();

  before(() => {
    cy.apiCreateProject({
      title: randomString(),
      descriptionPreview: randomString(),
      publicationStatus: 'published',
    })
      .then((project) => {
        projectId = project.body.data.id;
        return cy.apiCreateModeratorForProject({
          firstName: managerFirstName,
          lastName: managerLastName,
          email: managerEmail,
          password: randomString(12),
          projectId,
        });
      })
      .then((moderator) => {
        managerId = moderator.body.data.id;
      });
  });

  after(() => {
    cy.apiRemoveProject(projectId);
    cy.apiRemoveUser(managerId);
  });

  it('removes a manager after confirming', () => {
    cy.setAdminLoginCookie();
    cy.viewport(1400, 900);
    cy.visit(`admin/projects/${projectId}?project_backoffice_redesign`);

    cy.get('#e2e-share-dropdown-toggle').click();
    cy.contains(`${managerFirstName} ${managerLastName}`).should('exist');

    cy.get('[data-cy="e2e-share-access-menu"]').click();
    cy.get('[data-cy="e2e-share-remove-manager"]').click();

    cy.get('[role="dialog"]').contains('Remove manager').should('exist');
    cy.get('[data-cy="e2e-share-confirm-remove-manager"]').click();

    cy.get('[role="dialog"]').should('not.exist');
    cy.get('#e2e-share-dropdown-toggle').click();
    cy.get('[data-cy="e2e-share-access-menu"]').should('not.exist');
    cy.contains(`${managerFirstName} ${managerLastName}`).should('not.exist');
  });
});
