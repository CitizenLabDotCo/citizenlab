import { format, subMonths } from 'date-fns';

import { randomString } from '../../support/commands';

describe('Redesigned input manager', () => {
  const firstTitle = randomString(10);
  const secondTitle = randomString(10);
  let projectId: string;
  let phaseId: string;
  let firstIdeaId: string;
  let secondIdeaId: string;

  before(() => {
    cy.apiCreateProject({
      title: randomString(),
      descriptionPreview: randomString(),
      publicationStatus: 'published',
    })
      .then((project) => {
        projectId = project.body.data.id;
        return cy.apiCreatePhase({
          projectId,
          title: randomString(),
          startAt: format(subMonths(new Date(), 1), 'dd/MM/yyyy'),
          participationMethod: 'ideation',
          canPost: true,
          canComment: true,
          canReact: true,
        });
      })
      .then((phase) => {
        phaseId = phase.body.data.id;
        return cy.apiCreateIdea({
          phaseId,
          ideaTitle: firstTitle,
          ideaContent: randomString(30),
        });
      })
      .then((idea) => {
        firstIdeaId = idea.body.data.id;
        return cy.apiCreateIdea({
          phaseId,
          ideaTitle: secondTitle,
          ideaContent: randomString(30),
        });
      })
      .then((idea) => {
        secondIdeaId = idea.body.data.id;
      });
  });

  beforeEach(() => {
    cy.setAdminLoginCookie();
    cy.visit(
      `admin/projects/${projectId}/phases/${phaseId}/ideas?project_backoffice_redesign`
    );
  });

  after(() => {
    cy.apiRemoveProject(projectId);
  });

  it('switches between the list and the map with the same filters', () => {
    cy.intercept('GET', '**/web_api/v1/ideas/as_markers*').as('markers');

    cy.contains('button', /^Map$/).click();
    cy.wait('@markers').then(({ request, response }) => {
      expect(response?.statusCode).to.eq(200);
      expect(new URL(request.url).searchParams.get('phase')).to.eq(phaseId);
    });
    cy.get('#e2e-ideas-map').should('exist');

    cy.contains('button', /^List$/).click();
    cy.get('#e2e-ideas-map').should('not.exist');
    cy.get(`[data-cy="e2e-idea-row-${firstIdeaId}"]`).should('be.visible');
  });

  it('opens an input in the side panel through the url', () => {
    cy.get(`[data-cy="e2e-idea-row-${firstIdeaId}"]`)
      .contains(firstTitle)
      .click();

    cy.location('search').should('include', `selected_idea_id=${firstIdeaId}`);
    cy.get('#e2e-side-modal-content').contains(firstTitle);

    cy.reload();
    cy.get('#e2e-side-modal-content').contains(firstTitle);

    cy.get('[data-cy="e2e-modal-close-button"]').click();
    cy.location('search').should('not.include', 'selected_idea_id');
  });

  it('asks before closing an input with a public draft hidden behind the internal tab', () => {
    cy.get(`[data-cy="e2e-idea-row-${firstIdeaId}"]`)
      .contains(firstTitle)
      .click();
    cy.get('#submit-comment').type('A reply still being written');
    cy.get('[data-cy="e2e-comments-tab-internal"]').click();
    cy.get('[data-cy="e2e-modal-close-button"]').click();
    cy.get('[role="alertdialog"]').contains('button', 'Cancel').click();
    cy.get('[data-cy="e2e-comments-tab-public"]').click();
    cy.get('#submit-comment').should(
      'have.value',
      'A reply still being written'
    );
    cy.get('[data-cy="e2e-modal-close-button"]').click();
    cy.get('[role="alertdialog"]')
      .contains('button', 'Discard comment')
      .click();
    cy.location('search').should('not.include', 'selected_idea_id');
  });

  it('protects an internal draft when switching inputs', () => {
    cy.intercept('GET', '**/web_api/v1/app_configuration**', (request) => {
      request.continue((response) => {
        response.body.data.attributes.settings.internal_commenting = {
          allowed: true,
          enabled: true,
        };
      });
    });
    cy.intercept('GET', '**/ideas/*/internal_comments*', (request) => {
      request.reply({ data: [], links: { self: request.url, next: null } });
    });
    cy.reload();
    cy.get(`[data-cy="e2e-idea-row-${secondIdeaId}"]`)
      .contains(secondTitle)
      .click();
    cy.dataCy('e2e-comments-tab-internal').click();
    cy.get('#submit-comment').type('A note for the other managers');
    cy.dataCy('e2e-comments-tab-public').click();
    const step =
      '[role="dialog"] button[aria-label^="Previous "], [role="dialog"] button[aria-label^="Next "]';
    cy.get(step)
      .filter(':enabled')
      .not('[aria-disabled="true"]')
      .first()
      .click();
    cy.get('[role="alertdialog"]').contains('button', 'Cancel').click();
    cy.location('search').should('include', `selected_idea_id=${secondIdeaId}`);
    cy.dataCy('e2e-comments-tab-internal').click();
    cy.get('#submit-comment').should(
      'have.value',
      'A note for the other managers'
    );
    cy.get(step)
      .filter(':enabled')
      .not('[aria-disabled="true"]')
      .first()
      .click();
    cy.get('[role="alertdialog"]')
      .contains('button', 'Discard comment')
      .click();
    cy.location('search').should('include', `selected_idea_id=${firstIdeaId}`);
  });

  it('retries a committed official update without creating another one', () => {
    let savedId: string;
    let attempts = 0;
    cy.intercept(
      'POST',
      `**/ideas/${secondIdeaId}/official_feedback`,
      (request) => {
        attempts++;
        request.continue((response) => {
          if (attempts === 1) {
            expect(response.statusCode).to.eq(201);
            savedId = response.body.data.id;
            response.send({ statusCode: 503, body: {} });
          } else {
            expect(response.statusCode).to.eq(200);
            expect(response.body.data.id).to.eq(savedId);
          }
        });
      }
    ).as('secondUpdate');
    [firstIdeaId, secondIdeaId].forEach((id) =>
      cy.get(`[data-cy="e2e-idea-row-${id}"]`).find('label').first().click()
    );
    cy.contains('button', 'Official update').click();
    cy.get('[role="dialog"] textarea').first().type('An update for both ideas');
    cy.contains('button', /^Send$/).click();
    cy.wait('@secondUpdate');
    cy.get('[role="alert"]').should('contain.text', 'Could not post on 1 of 2');
    cy.get('[role="alert"]')
      .parent()
      .siblings('button[aria-label="Dismiss"]')
      .click();
    cy.get(`[data-cy="e2e-idea-row-${firstIdeaId}"] input`).should(
      'not.be.checked'
    );
    cy.contains('button', 'Official update').click();
    cy.get('[role="dialog"] textarea')
      .first()
      .should('have.value', 'An update for both ideas');
    cy.contains('button', /^Send$/).click();
    cy.wait('@secondUpdate').then(() => expect(attempts).to.eq(2));
  });

  it('clears an unsent official update when its recipients are deselected', () => {
    const select = (id: string) =>
      cy.get(`[data-cy="e2e-idea-row-${id}"]`).find('label').first().click();
    select(firstIdeaId);
    cy.contains('button', 'Official update').click();
    cy.get('[role="dialog"] textarea')
      .first()
      .type('Only for the first input{esc}');
    select(firstIdeaId);
    select(secondIdeaId);
    cy.contains('button', 'Official update').click();
    cy.get('[role="dialog"] textarea').first().should('have.value', '');
  });

  it('keeps the preview open when selecting an input property', () => {
    cy.get(`[data-cy="e2e-idea-row-${firstIdeaId}"]`)
      .contains(firstTitle)
      .click();
    // The first property menu is the status; its menu renders in a popover
    // outside the side panel.
    cy.get('#e2e-side-modal-content')
      .find('button[aria-haspopup="true"]')
      .first()
      .click();
    cy.get('[role="menu"] [role="menuitemradio"][aria-checked="true"]').click();
    cy.get('#e2e-side-modal-content')
      .contains(firstTitle)
      .scrollIntoView()
      .should('be.visible');
    cy.location('search').should('include', `selected_idea_id=${firstIdeaId}`);
  });

  it('starts with the timeline open and platform navigation hidden', () => {
    // The timeline starts closed in windows up to 1440 px wide.
    cy.viewport(1600, 900);
    cy.contains('Participation').should('be.visible');
    cy.get('[data-project-workspace-header]').then((header) => {
      // The button sits in the header row, centred on it.
      const middle = (element: HTMLElement) => {
        const { top, height } = element.getBoundingClientRect();
        return top + height / 2;
      };
      cy.get('[aria-label="Platform navigation"]').should((button) => {
        expect(middle(button[0])).to.be.closeTo(middle(header[0]), 1);
      });
    });
    cy.get('[aria-label="Platform navigation"]')
      .should('have.attr', 'aria-expanded', 'false')
      .click();
    cy.get('[aria-label="Platform navigation"]').should(
      'have.attr',
      'aria-expanded',
      'true'
    );
    // The opened navigation covers its button; Escape is pressed inside it.
    cy.get('[aria-label="Platform navigation"]')
      .parent()
      .next()
      .trigger('keydown', { key: 'Escape' });
    cy.get('[aria-label="Platform navigation"]').should(
      'have.attr',
      'aria-expanded',
      'false'
    );
  });

  it('opens the export dropdown without displaying an AI banner', () => {
    cy.contains('Explore AI-powered summaries').should('not.exist');
    cy.contains('button', 'Export').click();
    cy.get('[role="menu"]')
      .should('be.visible')
      .and('contain.text', 'Export all project inputs');
  });

  it('opens an input from its title button', () => {
    cy.get(`[data-cy="e2e-idea-row-${firstIdeaId}"]`)
      .contains('button', firstTitle)
      .click();

    cy.location('search').should('include', `selected_idea_id=${firstIdeaId}`);
    cy.get('#e2e-side-modal-content').contains(firstTitle);
  });

  it('filters the inputs with the search', () => {
    cy.get(`[data-cy="e2e-idea-row-${secondIdeaId}"]`).should('exist');

    cy.get('[data-cy="e2e-input-manager-search-toggle"]').click();
    cy.get('[data-cy="e2e-input-manager-search"] input').type(firstTitle);

    cy.location('search').should('include', `search=${firstTitle}`);
    cy.get(`[data-cy="e2e-idea-row-${firstIdeaId}"]`).should('exist');
    cy.get(`[data-cy="e2e-idea-row-${secondIdeaId}"]`).should('not.exist');
  });
});
