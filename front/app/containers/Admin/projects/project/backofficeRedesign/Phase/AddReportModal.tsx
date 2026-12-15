import React, { useState } from 'react';

import { router } from 'routes';

import alertDialogMessages from 'design-system/AlertDialog/messages';
import Banner from 'design-system/Banner';
import { InCardContext } from 'design-system/Field';
import { ListBoxOption } from 'design-system/ListBox';
import Modal from 'design-system/Modal';
import RadioGroup from 'design-system/RadioGroup';
import Select from 'design-system/Select';
import Text from 'design-system/Text';

import usePhase from 'api/phases/usePhase';
import usePhases from 'api/phases/usePhases';
import { PHASE_REPORT_TEMPLATE_METHODS } from 'api/reports/constants';
import useAddReport from 'api/reports/useAddReport';

import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import ChoiceRadio from 'containers/Admin/projects/_shared/components/ChoiceRadio';
import { findInitialPhase } from 'containers/Admin/projects/project/information/ReportTab/CreateReportModal/utils';
import reportBuilderMessages from 'containers/Admin/reporting/components/ReportBuilderPage/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './AddReportModal.module.css';
import messages from './messages';
import 'design-system/tokens.css';

type Template = 'blank' | 'phase';

interface Props {
  projectId: string;
  // The phase the report belongs to (an information phase).
  phaseId: string;
  opened: boolean;
  onClose: () => void;
}

const AddReportModal = ({ projectId, phaseId, opened, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const locale = useLocale();
  const { data: phases } = usePhases(projectId, 'all');
  const { refetch: refetchPhase, isFetching } = usePhase(phaseId);
  const { mutate: createReport, isPending } = useAddReport();

  // The phases a report can be built from, and the one picked by default.
  const templatePhases = (phases?.data ?? []).filter(({ attributes }) =>
    PHASE_REPORT_TEMPLATE_METHODS.includes(attributes.participation_method)
  );
  const [templatePhaseId, setTemplatePhaseId] = useState<string>();
  // The default skips phases that haven't started; with only such phases,
  // the first one is picked rather than none.
  const shownTemplatePhaseId =
    templatePhaseId ??
    (phases ? findInitialPhase(phases.data) : undefined) ??
    templatePhases.at(0)?.id;
  // Starts blank, as in the library; building from a phase is the second choice.
  const [shownTemplate, setTemplate] = useState<Template>('blank');
  const [failed, setFailed] = useState(false);

  const addReport = async () => {
    setFailed(false);
    // The cached phase may predate a report someone else made, and each phase
    // shows only one report.
    const { data: phase, isError } = await refetchPhase();
    if (isError || !phase) {
      setFailed(true);
      return;
    }
    if (phase.data.relationships.report?.data) {
      onClose();
      return;
    }

    createReport(
      { phase_id: phaseId },
      {
        // Through the router, so the guard can ask about unsaved changes.
        onSuccess: (report) =>
          router.navigate({
            to: '/$locale/admin/reporting/report-builder/$reportId/editor',
            params: { locale, reportId: report.data.id },
            search:
              shownTemplate === 'phase' && shownTemplatePhaseId
                ? { templatePhaseId: shownTemplatePhaseId }
                : {},
          }),
        onError: () => setFailed(true),
      }
    );
  };

  return (
    <Modal
      isOpen={opened}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      size={560}
      title={formatMessage(messages.addReportTitle)}
      secondaryAction={{
        label: formatMessage(alertDialogMessages.cancel),
        onPress: onClose,
      }}
      primaryAction={{
        label: formatMessage(messages.addReportButton),
        isPending: isFetching || isPending,
        isDisabled: shownTemplate === 'phase' && !shownTemplatePhaseId,
        onPress: addReport,
      }}
    >
      <div className={styles.body}>
        <Text variant="ui" tone="secondary">
          {formatMessage(messages.addReportDescription)}
        </Text>
        <RadioGroup
          aria-label={formatMessage(messages.addReportTitle)}
          value={shownTemplate}
          onChange={(value) =>
            setTemplate(value === 'phase' ? 'phase' : 'blank')
          }
        >
          <div className={styles.options}>
            <div className={styles.option}>
              <ChoiceRadio
                value="blank"
                title={formatMessage(messages.startFromScratch)}
                description={formatMessage(
                  messages.startFromScratchDescription
                )}
              />
            </div>
            <div className={styles.option}>
              <ChoiceRadio
                value="phase"
                title={formatMessage(messages.buildFromPastPhases)}
                description={formatMessage(
                  messages.buildFromPastPhasesDescription
                )}
                disabled={templatePhases.length === 0}
              />
              {/* With a choice of phases, the one to build from can be picked. */}
              {shownTemplate === 'phase' && templatePhases.length > 1 && (
                <div className={styles.phasePicker}>
                  <InCardContext.Provider value>
                    <Select
                      label={formatMessage(messages.reportTemplatePhase)}
                      value={shownTemplatePhaseId ?? null}
                      onChange={(key) => {
                        const phase = templatePhases.find(
                          ({ id }) => id === key
                        );
                        if (phase) setTemplatePhaseId(phase.id);
                      }}
                    >
                      {templatePhases.map((phase) => (
                        <ListBoxOption key={phase.id} id={phase.id}>
                          {localize(phase.attributes.title_multiloc)}
                        </ListBoxOption>
                      ))}
                    </Select>
                  </InCardContext.Provider>
                </div>
              )}
            </div>
          </div>
        </RadioGroup>
        {failed && (
          <Banner tone="error">
            {formatMessage(reportBuilderMessages.anErrorOccurred)}
          </Banner>
        )}
      </div>
    </Modal>
  );
};

export default AddReportModal;
