import moment from 'moment';

import { StatCardData } from '../../../../../../components/admin/GraphCards/StatCard/useStatCard/typings';

import { EventsCardLabels, eventsConfig } from './config';

describe('Events card data parsing', () => {
  beforeAll(() => {
    // Set 'now' as a fixed date - 2022-10-31
    jest.spyOn(Date, 'now').mockImplementation(() => {
      return new Date('2022-10-31T00:00:00.000Z').getTime();
    });
  });

  it('Transforms data correctly into data format required by the events stat card', () => {
    const expectedCardData: StatCardData = {
      cardTitle: 'Events',
      fileName: 'events',
      stats: [
        {
          label: 'Total',
          value: '3',
        },
        {
          label: 'Upcoming',
          value: '2',
        },
        {
          label: 'Completed',
          value: '1',
        },
      ],
    };

    const responseData = [[{ count: 3 }], [{ count: 2 }], [{ count: 1 }]];

    const labels: EventsCardLabels = {
      events: 'Events',
      periodLabel: '30 days',
      totalEvents: 'Total',
      upcoming: 'Upcoming',
      completed: 'Completed',
    };

    const data = eventsConfig.dataParser(responseData, labels, undefined);

    expect(data).toEqual(expectedCardData);
  });

  it('Only transforms total & completed when only 2 values present in response data', () => {
    const expectedCardData: StatCardData = {
      cardTitle: 'Events',
      fileName: 'events',
      stats: [
        {
          label: 'Total',
          value: '3',
        },
        {
          label: 'Completed',
          value: '1',
        },
      ],
    };

    const responseData = [[{ count: 3 }], [{ count: 1 }]];

    const labels: EventsCardLabels = {
      events: 'Events',
      periodLabel: '30 days',
      totalEvents: 'Total',
      upcoming: 'Upcoming',
      completed: 'Completed',
    };

    const data = eventsConfig.dataParser(responseData, labels, undefined);

    expect(data).toEqual(expectedCardData);
  });

  it('Passes the date and project filters as props, and completed events follow the date filters', () => {
    const params = eventsConfig.queryHandler({
      projectId: 'PROJECT_ID',
      startAtMoment: moment().set('year', 2020),
      endAtMoment: moment().set('year', 2021),
      resolution: 'week',
    });

    expect(params).toEqual({
      resolved_name: 'EventsStatsWidget',
      props: {
        project_id: 'PROJECT_ID',
        start_at: '2020-10-31',
        end_at: '2021-10-31',
        upcoming_start_at: '2022-10-31',
        upcoming_end_at: '2030-10-31',
        completed_start_at: '2020-10-31',
        completed_end_at: '2021-10-31',
      },
    });
  });

  it('Counts upcoming events from today to 2030 and completed events from 2010 to today by default', () => {
    const params = eventsConfig.queryHandler({
      projectId: undefined,
      startAtMoment: null,
      endAtMoment: null,
      resolution: 'month',
    });

    expect(params).toEqual({
      resolved_name: 'EventsStatsWidget',
      props: {
        upcoming_start_at: '2022-10-31',
        upcoming_end_at: '2030-10-31',
        completed_start_at: '2010-10-31',
        completed_end_at: '2022-10-31',
      },
    });
  });
});
