import React, { useMemo } from 'react';

import Skeleton from 'design-system/Skeleton';

import { useDemographicsLive } from 'api/graph_data_units';
import { DemographicField } from 'api/phase_insights/types';
import { IUserCustomFieldData } from 'api/user_custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import DemographicFieldCard from 'containers/Admin/projects/project/insights/demographics/DemographicFieldCard';
import chartMessages from 'containers/Admin/reporting/components/ReportBuilder/Widgets/ChartWidgets/DemographicsWidget/messages';
import { transformReportBuilderDemographics } from 'containers/Admin/reporting/components/ReportBuilder/Widgets/ChartWidgets/DemographicsWidget/utils';

import { useIntl } from 'utils/cl-intl';

interface Props {
  projectId: string;
  field: IUserCustomFieldData;
}

// The project-wide numbers the old Demographics tab showed, drawn as the
// Insights demographic card.
const DemographicCard = ({ projectId, field }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data, isLoading } = useDemographicsLive({
    custom_field_id: field.id,
    project_id: projectId,
  });

  const demographicField = useMemo((): DemographicField | null => {
    if (!data) return null;

    const rows = transformReportBuilderDemographics(
      data,
      localize,
      formatMessage(chartMessages.unknown),
      field.attributes.code ?? undefined
    );

    return {
      field_id: field.id,
      field_key: field.attributes.key,
      field_name: localize(field.attributes.title_multiloc),
      field_code: field.attributes.code,
      r_score: data.data.attributes.r_score,
      data_points: rows.map((row) => ({
        key: row.category,
        label: row.category,
        count: row.count,
        percentage: row.participants,
        population_percentage: row.population,
      })),
    };
  }, [data, localize, formatMessage, field]);

  if (isLoading || !demographicField) {
    return <Skeleton shape="block" height={220} />;
  }

  return <DemographicFieldCard field={demographicField} />;
};

export default DemographicCard;
