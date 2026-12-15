import React from 'react';

import Link from 'design-system/Link';

import configMessages from 'containers/Admin/projects/project/phaseSetup/components/PhaseParticipationConfig/messages';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

/** What to paste in the Konveio URL field, with the support article. */
const KonveioUrlHelp = () => {
  const { formatMessage } = useIntl();

  return (
    <FormattedMessage
      {...configMessages.konveioSupport}
      values={{
        supportArticleLink: (
          <Link
            href={formatMessage(configMessages.konveioSupportPageURL2)}
            target="_blank"
            rel="noreferrer"
          >
            {formatMessage(configMessages.konveioSupportArticle)}
          </Link>
        ),
      }}
    />
  );
};

export default KonveioUrlHelp;
