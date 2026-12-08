import React, { useState } from 'react';

import Banner from 'design-system/Banner';
import IconButton from 'design-system/IconButton';
import Spinner from 'design-system/Spinner';
import Text from 'design-system/Text';

import { IPhaseData, InputTerm } from 'api/phases/types';
import usePhases from 'api/phases/usePhases';
import { IProjectData } from 'api/projects/types';
import useUpdateProject from 'api/projects/useUpdateProject';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocalize from 'hooks/useLocalize';

import topicsMessages from 'containers/Admin/projects/project/topics/messages';

import { useRegisterPageSaver } from 'components/admin/PageSaveContext';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import Link from 'utils/cl-router/Link';
import { removeSearchParams } from 'utils/cl-router/removeSearchParams';
import { usePermission } from 'utils/permissions';

import styles from './InputTags.module.css';
import messages from './messages';
import PerspectivesSection from './PerspectivesSection';
import { usePublishDraftTagCount } from './TagCountContext';
import TagsEditor from './TagsEditor';
import useTagsDraft from './TagsEditor/useTagsDraft';
import { getSiblings } from './TagsEditor/utils';
import 'design-system/tokens.css';

const TOPICS_SETTINGS_PATH = '/admin/settings/topics/input';

interface Props {
  project: IProjectData;
  phase?: IPhaseData;
  inputTerm: InputTerm;
}
const InputTags = ({ project, phase, inputTerm: phaseInputTerm }: Props) => {
  const { formatMessage } = useIntl();
  // Survey respondents don't tag their responses: managers do, in Manage.
  const survey = phase?.attributes.participation_method === 'native_survey';
  const inputTerm = survey ? 'response' : phaseInputTerm;
  const localize = useLocalize();
  // Response tags are for managers only, so new ones start as internal.
  const draft = useTagsDraft(project.id, survey);
  usePublishDraftTagCount(
    draft.dirty && draft.tags ? getSiblings(draft.tags).length : undefined
  );
  const canAccessTopicsSettings = usePermission({
    action: 'access',
    item: { type: 'route', path: TOPICS_SETTINGS_PATH },
  });
  const { data: phases } = usePhases(project.id, 'all');
  const perspectivesActive = useFeatureFlag({ name: 'live_auto_input_topics' });
  const { mutateAsync: updateProject } = useUpdateProject();
  const [perspectives, setPerspectives] = useState(
    project.attributes.live_auto_input_topics_enabled
  );
  const [failed, setFailed] = useState(false);
  const others =
    phases?.data.filter(
      (other) =>
        other.id !== phase?.id &&
        ['ideation', 'voting', 'proposals'].includes(
          other.attributes.participation_method
        )
    ) ?? [];
  const save = async () => {
    setFailed(false);
    try {
      if (perspectives !== project.attributes.live_auto_input_topics_enabled) {
        await updateProject({
          projectId: project.id,
          live_auto_input_topics_enabled: perspectives,
        });
      }
      if (!(await draft.save())) throw new Error('Tags save failed');
    } catch (error) {
      setFailed(true);
      throw error;
    }
  };
  useRegisterPageSaver('input-tags', {
    dirty:
      draft.dirty ||
      perspectives !== project.attributes.live_auto_input_topics_enabled,
    save,
  });
  return (
    <div className={styles.inputTags}>
      <div className={styles.header}>
        <IconButton
          icon="arrow-left-16"
          aria-label={formatMessage(messages.back)}
          onPress={() => removeSearchParams(['input_tags'])}
        />
        <Text as="h2" variant="uiStrong" tone="primary">
          {formatMessage(messages.tagsTitle, { inputTerm })}
        </Text>
      </div>
      <p className={styles.intro}>
        {survey ? (
          <FormattedMessage {...messages.surveyTagsIntro} />
        ) : (
          <FormattedMessage {...messages.tagsIntro} values={{ inputTerm }} />
        )}
        {canAccessTopicsSettings && (
          <>
            {' '}
            <FormattedMessage
              {...topicsMessages.defaultInputTopicsInfo}
              values={{
                settingsLink: (
                  <Link to={TOPICS_SETTINGS_PATH}>
                    <FormattedMessage
                      {...topicsMessages.defaultInputTopicsSettings}
                    />
                  </Link>
                ),
              }}
            />
          </>
        )}
      </p>
      {others.length > 0 && (
        <div role="note">
          <Banner tone="neutral">
            {formatMessage(messages.sharedTags, {
              methods: others
                .map((other) => localize(other.attributes.title_multiloc))
                .join(', '),
              count: others.length,
            })}
          </Banner>
        </div>
      )}
      {perspectivesActive && !survey && (
        <PerspectivesSection
          enabled={perspectives}
          onChange={setPerspectives}
        />
      )}
      {failed && (
        // The workspace scrolls to this class after a failed save.
        <div className="e2e-error-message">
          <Banner tone="error">{formatMessage(messages.saveFailed)}</Banner>
        </div>
      )}
      {draft.tags ? <TagsEditor draft={draft} /> : <Spinner />}
    </div>
  );
};
export default InputTags;
