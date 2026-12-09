import moment from 'moment';

import { StatCardData } from '../../../../../../components/admin/GraphCards/StatCard/useStatCard/typings';

import { InvitationsCardLabels, invitationsConfig } from './config';

describe('Invitations card data parsing', () => {
  beforeAll(() => {
    // Set 'now' as a fixed date - 2022-10-31
    jest.spyOn(Date, 'now').mockImplementation(() => {
      return new Date('2022-10-31T00:00:00.000Z').getTime();
    });
  });

  it('Transforms data correctly into data format required by the invitations stat card', () => {
    const expectedCardData: StatCardData = {
      cardTitle: 'Invitations',
      fileName: 'invitations',
      periodLabel: '30 days',
      stats: [
        {
          label: 'Total',
          value: '5',
          lastPeriod: '4',
        },
        {
          label: 'Pending',
          value: '3',
        },
        {
          label: 'Accepted',
          value: '2',
          lastPeriod: '1',
        },
      ],
    };

    const responseData = [
      [{ count: 5 }],
      [{ count: 4 }],
      [{ count: 3 }],
      [{ count: 2 }],
      [{ count: 1 }],
    ];

    const labels: InvitationsCardLabels = {
      invitations: 'Invitations',
      periodLabel: '30 days',
      totalInvites: 'Total',
      pending: 'Pending',
      accepted: 'Accepted',
    };

    const data = invitationsConfig.dataParser(responseData, labels, undefined);

    expect(data).toEqual(expectedCardData);
  });

  it('Only transforms total & accepted when only 4 values present in response data', () => {
    const expectedCardData: StatCardData = {
      cardTitle: 'Invitations',
      fileName: 'invitations',
      periodLabel: 'Yesterday',
      stats: [
        {
          label: 'Total',
          value: '4',
          lastPeriod: '3',
        },
        {
          label: 'Accepted',
          value: '2',
          lastPeriod: '1',
        },
      ],
    };

    const responseData = [
      [{ count: 4 }],
      [{ count: 3 }],
      [{ count: 2 }],
      [{ count: 1 }],
    ];

    const labels: InvitationsCardLabels = {
      invitations: 'Invitations',
      periodLabel: 'Yesterday',
      totalInvites: 'Total',
      pending: 'Pending',
      accepted: 'Accepted',
    };

    const data = invitationsConfig.dataParser(responseData, labels, undefined);

    expect(data).toEqual(expectedCardData);
  });

  it('Always returns zero values if a project filter is present', () => {
    const expectedCardData: StatCardData = {
      cardTitle: 'Invitations',
      fileName: 'invitations',
      periodLabel: 'Yesterday',
      stats: [
        {
          label: 'Total',
          value: '-',
          lastPeriod: '-',
        },
        {
          label: 'Accepted',
          value: '-',
          lastPeriod: '-',
        },
      ],
    };

    const responseData = [
      [{ count: 4 }],
      [{ count: 3 }],
      [{ count: 2 }],
      [{ count: 1 }],
    ];

    const labels: InvitationsCardLabels = {
      invitations: 'Invitations',
      periodLabel: 'Yesterday',
      totalInvites: 'Total',
      pending: 'Pending',
      accepted: 'Accepted',
    };

    const data = invitationsConfig.dataParser(
      responseData,
      labels,
      'PROJECT_ID'
    );

    expect(data).toEqual(expectedCardData);
  });

  it('Compares with the last 30 days by default', () => {
    const params = invitationsConfig.queryHandler({
      projectId: undefined,
      startAtMoment: null,
      endAtMoment: null,
      resolution: 'month',
    });

    expect(params).toEqual({
      resolved_name: 'InvitationsWidget',
      props: {
        compare_start_at: '2022-10-01',
        compare_end_at: '2022-10-31',
      },
    });
  });

  it('Passes the date filters as props, and never the project', () => {
    const params = invitationsConfig.queryHandler({
      projectId: 'PROJECT_ID',
      startAtMoment: moment().set('year', 2020),
      endAtMoment: moment().set('year', 2021),
      resolution: 'week',
    });

    expect(params).toEqual({
      resolved_name: 'InvitationsWidget',
      props: {
        start_at: '2020-10-31',
        end_at: '2021-10-31',
        compare_start_at: '2022-10-24',
        compare_end_at: '2022-10-31',
      },
    });
  });
});
