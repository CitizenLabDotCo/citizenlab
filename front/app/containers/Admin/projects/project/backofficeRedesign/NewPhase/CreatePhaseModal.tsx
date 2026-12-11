import React, { useState } from 'react';

import { CLErrors, Multiloc } from 'typings';

import Banner from 'design-system/Banner';
import { fieldStyles } from 'design-system/Field';
import Modal from 'design-system/Modal';
import TextField from 'design-system/TextField';
import Tooltip, { TooltipTarget } from 'design-system/Tooltip';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import { ParticipationMethod } from 'api/phases/types';
import useAddPhase from 'api/phases/useAddPhase';
import usePhases from 'api/phases/usePhases';

import { fileAttachmentErrors } from 'containers/Admin/projects/_shared/usePhaseFileAttachments';
import PhaseDatePicker, {
  PhaseDates,
} from 'containers/Admin/projects/project/phaseSetup/components/PhaseDatePicker';
import usePhaseDateRanges from 'containers/Admin/projects/project/phaseSetup/components/PhaseDatePicker/usePhaseDateRanges';
import { isSurveyMethod } from 'containers/Admin/projects/project/phaseSetup/components/PhaseParticipationConfig/components/SurveyMethodChoices';
import configMessages from 'containers/Admin/projects/project/phaseSetup/components/PhaseParticipationConfig/messages';
import phaseSetupMessages from 'containers/Admin/projects/project/phaseSetup/messages';
import useNewPhaseDefaults from 'containers/Admin/projects/project/phaseSetup/useNewPhaseDefaults';
import { validateDates } from 'containers/Admin/projects/project/phaseSetup/validate';

import hasText from 'components/admin/MultilocFields/hasText';
import MultilocTitleField from 'components/admin/MultilocFields/MultilocTitleField';
import useApiErrorText from 'components/admin/MultilocFields/useApiErrorText';

import { useIntl } from 'utils/cl-intl';

import KonveioUrlHelp from '../Phase/BuildPanel/BuildFields/KonveioUrlHelp';
import buildFieldsMessages from '../Phase/BuildPanel/BuildFields/messages';
import datesMessages from '../Phase/BuildPanel/BuildFields/PhaseDates/messages';
import setupTitle from '../Phase/BuildPanel/BuildFields/setupTitle';

import styles from './CreatePhaseModal.module.css';
import defaultNewPhaseDates from './defaultNewPhaseDates';
import messages from './messages';
import 'design-system/tokens.css';

const TITLE_ID = 'create-phase-title';
const DOCUMENT_URL_ID = 'create-phase-document-url';

// An edited field drops its error from the last attempt.
const withoutErrors = (errors: CLErrors | null, fields: string[]) =>
  errors &&
  Object.fromEntries(
    Object.entries(errors).filter(([field]) => !fields.includes(field))
  );

interface Props {
  projectId: string;
  participationMethod: ParticipationMethod;
  standalone: boolean;
  onCancel: () => void;
  onCreated: (phaseId: string) => void;
}

// Asks for what a phase needs before it can be saved: its title and dates, and
// the document's URL for document annotation. It then saves the phase with the
// method's defaults, so every other setting opens on a saved phase.
const CreatePhaseModal = ({
  projectId,
  participationMethod,
  standalone,
  onCancel,
  onCreated,
}: Props) => {
  const { data: phases } = usePhases(projectId);
  const { data: tenant } = useAppConfiguration();
  const timeZone = tenant?.data.attributes.settings.core.timezone;

  if (!phases || !timeZone) return null;

  return (
    <CreatePhaseForm
      projectId={projectId}
      participationMethod={participationMethod}
      standalone={standalone}
      onCancel={onCancel}
      onCreated={onCreated}
      initialDates={defaultNewPhaseDates({
        phases: phases.data,
        standalone,
        timeZone,
      })}
    />
  );
};

const CreatePhaseForm = ({
  projectId,
  participationMethod,
  standalone,
  onCancel,
  onCreated,
  initialDates,
}: Props & { initialDates: PhaseDates }) => {
  const { formatMessage } = useIntl();
  const apiErrorText = useApiErrorText();
  const { data: phases } = usePhases(projectId);
  const newPhaseDefaults = useNewPhaseDefaults();
  const { mutateAsync: addPhase, isPending } = useAddPhase();

  const [title, setTitle] = useState<Multiloc>({});
  const [dates, setDates] = useState<PhaseDates>(initialDates);
  const [documentUrl, setDocumentUrl] = useState('');
  const [dateError, setDateError] = useState<string>();
  const [errors, setErrors] = useState<CLErrors | null>(null);

  const ranges = usePhaseDateRanges({
    formData: dates,
    standalone,
    newPhase: true,
  });

  const asksDocumentUrl = participationMethod === 'document_annotation';
  const titleDone = Object.values(title).some(hasText);
  const disabledReason = !titleDone
    ? formatMessage(messages.addTitleToCreate)
    : !dates.start_at
    ? formatMessage(messages.addDatesToCreate)
    : asksDocumentUrl && !documentUrl.trim()
    ? formatMessage(messages.addDocumentUrlToCreate)
    : undefined;

  const datesLabel = formatMessage(
    isSurveyMethod(participationMethod)
      ? datesMessages.surveyDates
      : phaseSetupMessages.datesLabel
  );
  const baseError = apiErrorText(errors?.base);
  const documentUrlLabel = formatMessage(
    configMessages.konveioDocumentAnnotationEmbedUrl
  );
  const documentUrlError = apiErrorText(errors?.document_annotation_embed_url);

  const create = async () => {
    if (!newPhaseDefaults || isPending) return;

    const datesCheck = validateDates(
      dates,
      phases,
      formatMessage,
      undefined,
      standalone
    );
    setDateError(datesCheck.errors.phaseDateError);
    if (!datesCheck.isValidated) return;

    setErrors(null);
    try {
      const { data: phase } = await addPhase({
        projectId,
        ...newPhaseDefaults(participationMethod, standalone),
        title_multiloc: title,
        ...dates,
        ...(asksDocumentUrl && { document_annotation_embed_url: documentUrl }),
      });
      onCreated(phase.id);
    } catch (error) {
      setErrors(fileAttachmentErrors(error));
    }
  };

  return (
    <Modal
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onCancel();
      }}
      isCloseDisabled={isPending}
      size={560}
      title={formatMessage(setupTitle(participationMethod))}
      secondaryAction={{
        label: formatMessage(messages.cancel),
        isDisabled: isPending,
        'data-cy': 'e2e-create-phase-cancel',
      }}
      primaryAction={{
        label: formatMessage(messages.create),
        disabledReason,
        isPending,
        onPress: create,
        'data-cy': 'e2e-create-phase',
      }}
      data-cy="e2e-create-phase-modal"
    >
      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor={TITLE_ID} className={fieldStyles.labelInCard}>
            {formatMessage(phaseSetupMessages.titleLabel)}
          </label>
          <MultilocTitleField
            id={TITLE_ID}
            aria-label={formatMessage(phaseSetupMessages.titleLabel)}
            placeholder={formatMessage(buildFieldsMessages.phaseTitle)}
            placeholderInLanguage={(language) =>
              formatMessage(buildFieldsMessages.phaseTitleInLanguage, {
                language,
              })
            }
            valueMultiloc={title}
            onChange={(title_multiloc) => {
              setTitle(title_multiloc);
              setErrors((errors) => withoutErrors(errors, ['title_multiloc']));
            }}
            errorMessage={apiErrorText(errors?.title_multiloc)}
          />
        </div>
        {ranges && (
          <div className={styles.field}>
            {/* The picker is named by its own label; this one is only seen. */}
            <span className={fieldStyles.labelInCard} aria-hidden>
              {datesLabel}
            </span>
            <PhaseDatePicker
              ranges={ranges}
              errors={errors}
              validationErrors={{ phaseDateError: dateError }}
              onChange={(newDates) => {
                setDates(newDates);
                setDateError(undefined);
                setErrors((errors) =>
                  withoutErrors(errors, ['start_at', 'end_at', 'base'])
                );
              }}
              variant="panel"
              label={datesLabel}
            />
          </div>
        )}
        {asksDocumentUrl && (
          <div className={styles.field}>
            <label
              htmlFor={DOCUMENT_URL_ID}
              className={fieldStyles.labelInCard}
            >
              {/* The same help as the URL card in Build: what to paste here. */}
              <Tooltip content={<KonveioUrlHelp />}>
                <TooltipTarget>{documentUrlLabel}</TooltipTarget>
              </Tooltip>
            </label>
            <TextField
              id={DOCUMENT_URL_ID}
              aria-label={documentUrlLabel}
              placeholder="https://"
              value={documentUrl}
              isInvalid={!!documentUrlError}
              errorMessage={documentUrlError}
              onChange={(url) => {
                setDocumentUrl(url);
                setErrors((errors) =>
                  withoutErrors(errors, ['document_annotation_embed_url'])
                );
              }}
            />
          </div>
        )}
        {baseError && <Banner tone="error">{baseError}</Banner>}
      </div>
    </Modal>
  );
};

export default CreatePhaseModal;
