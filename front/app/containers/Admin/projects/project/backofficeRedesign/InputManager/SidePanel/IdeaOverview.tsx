import React from 'react';

import dayFirstLocale from 'design-system/DateField/dayFirstLocale';
import Divider from 'design-system/Divider';
import Icon from 'design-system/Icon';
import Text from 'design-system/Text';

import { IIdeaData } from 'api/ideas/types';
import { IPhaseData } from 'api/phases/types';

import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { ManagerType } from 'components/admin/PostManager';
import IdeaOfficialFeedbackModal from 'components/admin/PostManager/components/IdeaOfficialFeedbackModal';
import CommentsSection from 'components/PostShowComponents/Comments/CommentsSection';
import { CommentsVariantContext } from 'components/PostShowComponents/Comments/commentsVariant';
import OfficialFeedback from 'components/PostShowComponents/OfficialFeedback';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import ChannelLabel from '../ChannelLabel';
import messages from '../messages';

import AssigneeProperty from './AssigneeProperty';
import AuthorName from './AuthorName';
import CommentsSummary from './CommentsSummary';
import CommonGroundReactions from './CommonGroundReactions';
import FlagProperty from './FlagProperty';
import IdeaContent from './IdeaContent';
import PhasesProperty from './PhasesProperty';
import PropertyRow from './PropertyRow';
import QuickActions from './QuickActions';
import styles from './SidePanel.module.css';
import StatusProperty from './StatusProperty';
import TagsProperty from './TagsProperty';
import VotingDetails from './VotingDetails';

// The library writes the posted date day first: "18 November 2026".
const dayFirstDate = (date: string, locale: string) =>
  new Intl.DateTimeFormat(dayFirstLocale(locale), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(date));

interface Props {
  idea: IIdeaData;
  type: ManagerType;
  /** The phase whose inputs are listed. Absent when all phases are listed. */
  listedPhase: IPhaseData | undefined;
  onEdit: () => void;
  onDeleted: () => void;
}

const IdeaOverview = ({
  idea,
  type,
  listedPhase,
  onEdit,
  onDeleted,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const locale = useLocale();
  const { attributes } = idea;
  const isProposals = type === 'ProjectProposals';
  // An input in the bin can only be read or restored. Its comments and
  // updates are gone with it until then.
  const isDeleted = !!attributes.restorable_until;
  // Where the input is, while the phase shows its inputs on a map.
  const mapIsOn = (
    listedPhase?.attributes.available_views ?? [
      listedPhase?.attributes.presentation_mode,
    ]
  ).includes('map');
  const showsLocation = mapIsOn && !!attributes.location_description;
  // The AI summary of the comments belongs to the analysis of a phase: the
  // listed one, or else the input's first.
  const summaryPhaseId =
    listedPhase?.id ?? idea.relationships.phases.data.at(0)?.id;
  // Statements can't move into other phases, which only list idea phases.
  const showPhases =
    !isProposals &&
    listedPhase?.attributes.participation_method !== 'common_ground';

  return (
    <div className={styles.overview}>
      <div className={styles.summary}>
        <Text as="h2" variant="body" tone="primary">
          {localize(attributes.title_multiloc)}
        </Text>
        <IdeaContent idea={idea} />
        <div className={styles.byline}>
          <span>
            <FormattedMessage
              {...messages.postedBy}
              values={{ author: <AuthorName idea={idea} /> }}
            />
          </span>
          {attributes.published_at && (
            <span>{dayFirstDate(attributes.published_at, locale)}</span>
          )}
        </div>
        <div className={styles.reactionsRow}>
          <div className={styles.reactions}>
            <span className={styles.reaction}>
              <Icon name="thumbs-up-16" className={styles.reactionIcon} />
              {attributes.likes_count}
            </span>
            {!isProposals && (
              <span className={styles.reaction}>
                <Icon name="thumbs-down-16" className={styles.reactionIcon} />
                {attributes.dislikes_count}
              </span>
            )}
          </div>
          {!isDeleted && (
            <QuickActions idea={idea} onEdit={onEdit} onDeleted={onDeleted} />
          )}
        </div>
      </div>

      <CommonGroundReactions phase={listedPhase} ideaId={idea.id} />

      {!isDeleted && (
        <>
          <Divider />

          <div className={styles.properties}>
            <StatusProperty idea={idea} type={type} />
            <AssigneeProperty idea={idea} />
            <TagsProperty idea={idea} source="people" />
            {attributes.channel && (
              <PropertyRow label={formatMessage(messages.filterSource)}>
                <span className={styles.source}>
                  <ChannelLabel channel={attributes.channel} />
                </span>
              </PropertyRow>
            )}
            <FlagProperty idea={idea} onDeleted={onDeleted} />
            <TagsProperty idea={idea} source="ai" />
            {showsLocation && (
              <PropertyRow label={formatMessage(messages.locationRow)}>
                <span className={styles.location}>
                  {attributes.location_description}
                </span>
              </PropertyRow>
            )}
            {showPhases && <PhasesProperty idea={idea} />}
            <VotingDetails idea={idea} phase={listedPhase} />
          </div>

          <Divider />

          {/* Shared feedback and comment components; their 'panel' variant is the side-panel look. */}
          <OfficialFeedback postId={idea.id} permissionToPost variant="panel" />
          <CommentsVariantContext.Provider value="panel">
            <CommentsSection
              postId={idea.id}
              allowAnonymousParticipation={
                listedPhase?.attributes.allow_anonymous_participation
              }
              showInternalComments
              panelHeader={
                summaryPhaseId && (
                  <CommentsSummary
                    phaseId={summaryPhaseId}
                    ideaId={idea.id}
                    commentsCount={attributes.comments_count}
                  />
                )
              }
            />
          </CommentsVariantContext.Provider>
          <IdeaOfficialFeedbackModal ideaId={idea.id} variant="panel" />
        </>
      )}
    </div>
  );
};

export default IdeaOverview;
