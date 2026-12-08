const NAMED_QUERIES = [
  'ProjectStatusWidget',
  'InputStatusWidget',
  'EventsStatsWidget',
  'EmailDeliveriesWidget',
  'InvitationsWidget',
];

describe('/admin route', () => {
  beforeEach(() => {
    cy.setAdminLoginCookie();
    NAMED_QUERIES.forEach((name) => {
      cy.intercept({
        method: 'GET',
        pathname: '/web_api/v1/reports/graph_data_units/live',
        query: { resolved_name: name },
      }).as(name);
    });
    cy.intercept('/web_api/v1/analytics*', cy.spy().as('analyticsRequest'));
    cy.visit('/admin/dashboard/overview');
  });

  it('Shows the summary tab and all its graphs', () => {
    cy.get('.intercom-admin-dashboard-tab-overview.active').contains(
      'Overview'
    );
    cy.get('#e2e-registrations-by-time-chart')
      .find('.recharts-wrapper')
      .find('.recharts-surface');
    cy.get('#e2e-participants-by-time-chart')
      .find('.recharts-wrapper')
      .find('.recharts-surface');
    cy.get('#e2e-ideas-chart');
    cy.get('#e2e-comments-chart');
    cy.get('#e2e-reactions-chart');
    cy.get('.e2e-resource-by-topic-chart');
    cy.get('.e2e-resource-by-project-chart');

    NAMED_QUERIES.forEach((name) => {
      cy.wait(`@${name}`).then(({ response }) => {
        expect(response?.statusCode).to.eq(200);
        expect(response?.body.data.attributes).to.be.an('array');
      });
    });
    cy.get('@analyticsRequest').should('not.have.been.called');
  });
});
