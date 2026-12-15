import React from 'react';

import { colors } from '@citizenlab/cl2-component-library';

import { ICustomFieldInputType } from 'api/custom_fields/types';
import { LogicConfig, ResultUngrouped } from 'api/survey_results/types';

import SurveyBarsHorizontal from 'components/admin/Graphs/SurveyBars/SurveyBarsHorizontal';
import SurveyBarsVertical from 'components/admin/Graphs/SurveyBars/SurveyBarsVertical';

import LineLocationQuestion from '../MappingQuestions/LineLocationQuestion';
import MultipointLocationQuestion from '../MappingQuestions/MultipointLocationQuestion';
import PointLocationQuestion from '../MappingQuestions/PointLocationQuestion';
import PolygonLocationQuestion from '../MappingQuestions/PolygonLocationQuestion';
import StaticMapScreenshot from '../MappingQuestions/StaticMapScreenshot';
import MatrixQuestion from '../MatrixQuestion';
import NumberQuestion from '../NumberQuestion';
import RankingQuestion from '../RankingQuestion';
import SentimentQuestion from '../SentimentQuestion';
import TextQuestion from '../TextQuestion';
import { determineAnswerType } from '../utils';

type FormResultQuestionValueProps = {
  result: ResultUngrouped;
  logicConfig: LogicConfig;
  isPdfExport?: boolean;
};

const FormResultQuestionValue = ({
  result,
  logicConfig,
  isPdfExport,
}: FormResultQuestionValueProps) => {
  const hasAnswersOfType: ICustomFieldInputType | undefined =
    determineAnswerType(result);

  const {
    textResponses,
    pointResponses,
    lineResponses,
    polygonResponses,
    multipointResponses,
    numberResponses,
    customFieldId,
    mapConfigId,
  } = result;

  switch (hasAnswersOfType) {
    case 'ranking':
      return <RankingQuestion result={result} />;
    case 'rating':
      return (
        <SurveyBarsVertical
          questionResult={result}
          colorScheme={[colors.primary]}
          logicConfig={logicConfig}
        />
      );
    case 'matrix_linear_scale':
      return <MatrixQuestion result={result} logicConfig={logicConfig} />;
    case 'sentiment_linear_scale':
      return <SentimentQuestion result={result} logicConfig={logicConfig} />;
    case 'multiselect':
      return (
        <>
          <SurveyBarsHorizontal
            questionResult={result}
            colorScheme={[colors.primary]}
            logicConfig={logicConfig}
          />
          {textResponses && (
            <TextQuestion
              textResponses={textResponses}
              customFieldId={customFieldId}
              textResponseSource="other_option"
            />
          )}
        </>
      );
    case 'text':
      return textResponses ? (
        <TextQuestion
          textResponses={textResponses}
          customFieldId={customFieldId}
          textResponseSource="free_text"
        />
      ) : null;

    case 'number': {
      return numberResponses ? (
        <NumberQuestion
          numberResponses={numberResponses}
          result={result}
          logicConfig={logicConfig}
        />
      ) : null;
    }
    case 'point': {
      if (isPdfExport) {
        return <StaticMapScreenshot customFieldId={customFieldId} />;
      }
      return pointResponses ? (
        <PointLocationQuestion
          pointResponses={pointResponses}
          mapConfigId={mapConfigId}
          customFieldId={customFieldId}
        />
      ) : null;
    }
    case 'line': {
      if (isPdfExport) {
        return <StaticMapScreenshot customFieldId={customFieldId} />;
      }
      return lineResponses ? (
        <LineLocationQuestion
          lineResponses={lineResponses}
          mapConfigId={mapConfigId}
          customFieldId={customFieldId}
        />
      ) : null;
    }
    case 'polygon': {
      if (isPdfExport) {
        return <StaticMapScreenshot customFieldId={customFieldId} />;
      }
      return polygonResponses ? (
        <PolygonLocationQuestion
          polygonResponses={polygonResponses}
          mapConfigId={mapConfigId}
          customFieldId={customFieldId}
        />
      ) : null;
    }
    case 'multipoint': {
      if (isPdfExport) {
        return <StaticMapScreenshot customFieldId={customFieldId} />;
      }
      return multipointResponses ? (
        <MultipointLocationQuestion
          multipointResponses={multipointResponses}
          mapConfigId={mapConfigId}
          customFieldId={customFieldId}
        />
      ) : null;
    }
    default:
      return null;
  }
};

export default FormResultQuestionValue;
