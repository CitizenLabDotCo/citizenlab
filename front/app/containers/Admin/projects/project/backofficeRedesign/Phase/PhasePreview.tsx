import React from 'react';

import { useRouter } from '@tanstack/react-router';

import useFileAttachments from 'api/file_attachments/useFileAttachments';
import { IPhaseData } from 'api/phases/types';
import usePhase from 'api/phases/usePhase';
import usePhases from 'api/phases/usePhases';
import useProjectById from 'api/projects/useProjectById';

import useLocale from 'hooks/useLocale';

import PhonePreviewBackdrop from 'containers/Admin/projects/_shared/components/PhonePreviewBackdrop';
import PreviewProjectButton from 'containers/Admin/projects/_shared/components/PreviewProjectButton';

import PhasePreviewFrame from 'components/admin/PhasePreview';
import { usePhasePreviewDraft } from 'components/admin/PhasePreview/DraftContext';

import { useIntl } from 'utils/cl-intl';

import StageSkeleton from '../WorkspaceSkeleton/StageSkeleton';

import messages from './messages';

interface Props {
  projectId: string;
  phase?: IPhaseData;
}

const PhasePreview = ({ projectId, phase: givenPhase }: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const router = useRouter();
  const { data: project } = useProjectById(projectId);
  const { data: phases } = usePhases(projectId);
  // The cached phase, so counts such as the voting options follow inputs
  // added since the page opened.
  const { data: cachedPhase } = usePhase(givenPhase?.id);
  const phase = givenPhase && (cachedPhase?.data ?? givenPhase);
  const { attachmentFileIds, ...edits } = usePhasePreviewDraft(phase?.id);
  const { data: attachments } = useFileAttachments({
    attachable_id: phase?.id,
    attachable_type: 'Phase',
  });

  if (!project || !phases) return <StageSkeleton />;

  const phaseIndex = phases.data.findIndex(({ id }) => id === phase?.id);
  const slug = project.data.attributes.slug;
  const src = router.buildLocation({
    to: '/$locale/projects/$slug/$phaseNumber',
    params: {
      locale,
      slug,
      phaseNumber: String(
        phaseIndex >= 0 ? phaseIndex + 1 : phases.data.length + 1
      ),
    },
  }).href;

  return (
    <PhonePreviewBackdrop action={<PreviewProjectButton slug={slug} />}>
      <PhasePreviewFrame
        key={phase?.id ?? 'new'}
        src={src}
        title={formatMessage(messages.phasePreviewTitle)}
        snapshot={{
          project: project.data,
          phase,
          draft: edits,
          attachmentIds: attachments?.data.map(({ id }) => id),
          attachmentFileIds,
        }}
        skeleton
      />
    </PhonePreviewBackdrop>
  );
};

export default PhasePreview;
