import React, { useCallback, useEffect, useState } from 'react';

import {
  Box,
  Input,
  LocaleSwitcher,
  colors,
  fontSizes,
  Title,
} from '@citizenlab/cl2-component-library';
import { forOwn, isEmpty } from 'lodash-es';
import styled from 'styled-components';
import { Multiloc, SupportedLocale } from 'typings';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import { TranslatedFrame } from 'design-system/TranslatedTextArea';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import { IOfficialFeedbackData as IIdeaOfficialFeedbackData } from 'api/idea_official_feedback/types';
import useAddIdeaOfficialFeedback from 'api/idea_official_feedback/useAddIdeaOfficialFeedback';
import useUpdateIdeaOfficialFeedback from 'api/idea_official_feedback/useUpdateIdeaOfficialFeedback';

import useAppConfigurationLocales from 'hooks/useAppConfigurationLocales';
import useLocale from 'hooks/useLocale';

import { appLocalePairs } from 'containers/App/constants';

import hasText from 'components/admin/MultilocFields/hasText';
import MultilocTextField from 'components/admin/MultilocFields/MultilocTextField';
import { Section } from 'components/admin/Section';
import { panelTextAreaStyle } from 'components/PostShowComponents/Comments/commentsVariant';
import { formatEditableCommentContent } from 'components/PostShowComponents/utils';
import ButtonWithLink from 'components/UI/ButtonWithLink';
import Error from 'components/UI/Error';
import MentionsTextArea from 'components/UI/MentionsTextArea';

import { trackEventByName } from 'utils/analytics';
import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { isPage, isNilOrError } from 'utils/helperUtils';
import { weglotTranslateSubmission, WeglotDataOrEmpty } from 'utils/weglot';

import messages from './messages';
import panelStyles from './OfficialFeedbackPanel.module.css';
import tracks from './tracks';
import 'design-system/tokens.css';

const Container = styled.div``;

const FormLabel = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 15px;
`;

const StyledLocaleSwitcher = styled(LocaleSwitcher)`
  width: auto;
  flex: 1;
`;

const StyledMentionsTextArea = styled(MentionsTextArea)`
  margin-bottom: 12px;
`;

const StyledInput = styled(Input)`
  margin-bottom: 12px;
`;

const StyledError = styled(Error)`
  margin-bottom: 12px;
`;

const SuccessMessage = styled.div`
  font-size: ${fontSizes.base}px;
  color: ${colors.success};
  font-weight: 400;
  line-height: normal;
  margin-left: 14px;
`;

const ButtonContainer = styled.div`
  display: flex;
`;

const SubmitButton = styled(ButtonWithLink)``;

const CancelButton = styled(ButtonWithLink)`
  margin-left: 10px;
`;

export interface OfficialFeedbackFormValues {
  bodyMultiloc: Multiloc;
  authorMultiloc: Multiloc;
}

interface Props {
  postId?: string;
  formType: 'new' | 'edit';
  feedback?: IIdeaOfficialFeedbackData;
  className?: string;
  onClose?: () => void;
  variant?: 'default' | 'panel';
}

const OfficialFeedbackForm = ({
  formType,
  feedback,
  postId,
  onClose,
  className,
  variant = 'default',
}: Props) => {
  const { formatMessage } = useIntl();
  const isPanel = variant === 'panel';
  const { data: appConfiguration } = useAppConfiguration();
  const locale = useLocale();
  const tenantLocales = useAppConfigurationLocales();
  const { mutate: addOfficialFeedbackToIdea } = useAddIdeaOfficialFeedback();
  const { mutate: updateIdeaOfficialFeedback } =
    useUpdateIdeaOfficialFeedback();

  const [selectedLocale, setSelectedLocale] = useState<SupportedLocale | null>(
    null
  );
  const [formValues, setFormValues] = useState<OfficialFeedbackFormValues>({
    bodyMultiloc: {},
    authorMultiloc: {},
  });
  const [processing, setProcessing] = useState<boolean>(false);
  const [error, setError] = useState<boolean>(false);
  const [success, setSuccess] = useState<boolean>(false);

  const getEmptyFormValues = useCallback(() => {
    const formValues = {
      bodyMultiloc: {},
      authorMultiloc: {},
    };

    if (!isNilOrError(tenantLocales)) {
      tenantLocales.forEach((locale) => {
        formValues.bodyMultiloc[locale] = '';
        formValues.authorMultiloc[locale] = '';
      });
    }

    return formValues;
  }, [tenantLocales]);

  useEffect(() => {
    const getPreviouslySavedFormValues = () => {
      const formValues = {
        authorMultiloc: feedback?.attributes.author_multiloc || {},
        bodyMultiloc: {},
      };

      if (feedback) {
        forOwn(feedback.attributes.body_multiloc, (bodyText, locale) => {
          formValues.bodyMultiloc[locale] = formatEditableCommentContent(
            bodyText || ''
          );
        });
      }

      return formValues;
    };
    if (!isNilOrError(locale)) {
      setSelectedLocale(locale);
    }
    setFormValues(
      formType === 'new' ? getEmptyFormValues() : getPreviouslySavedFormValues()
    );
  }, [locale, formType, feedback, getEmptyFormValues]);

  const handleOnLocaleChange = (locale: SupportedLocale) => {
    setSelectedLocale(locale);
  };

  const handleBodyOnChange = (
    body: string,
    locale: SupportedLocale | undefined
  ) => {
    if (locale) {
      setError(false);
      setSuccess(false);
      setFormValues({
        ...formValues,
        bodyMultiloc: {
          ...formValues.bodyMultiloc,
          [locale]: body,
        },
      });
    }
  };

  const handleAuthorOnChange = (
    author: string,
    locale: SupportedLocale | undefined
  ) => {
    if (locale) {
      setError(false);
      setSuccess(false);
      setFormValues({
        ...formValues,
        authorMultiloc: {
          ...formValues.authorMultiloc,
          [locale]: author,
        },
      });
    }
  };

  const validate = () => {
    let validated = false;

    if (!isNilOrError(tenantLocales)) {
      tenantLocales.forEach((locale) => {
        if (
          !isEmpty(formValues.authorMultiloc[locale]) &&
          !isEmpty(formValues.bodyMultiloc[locale])
        ) {
          validated = true;
        }
      });

      tenantLocales.forEach((locale) => {
        if (
          (!isEmpty(formValues.authorMultiloc[locale]) &&
            isEmpty(formValues.bodyMultiloc[locale])) ||
          (isEmpty(formValues.authorMultiloc[locale]) &&
            !isEmpty(formValues.bodyMultiloc[locale]))
        ) {
          validated = false;
        }
      });
    }

    return validated;
  };

  const submit = async () => {
    if (!processing && validate()) {
      setProcessing(true);
      setError(false);
      setSuccess(false);

      const feedbackValues: {
        author_multiloc: Multiloc;
        body_multiloc: Multiloc;
        weglot_data: WeglotDataOrEmpty;
      } = {
        author_multiloc: formValues.authorMultiloc,
        body_multiloc: {} as Multiloc,
        weglot_data: {},
      };

      forOwn(formValues.bodyMultiloc, (bodyText, locale) => {
        feedbackValues.body_multiloc[locale] = (bodyText || '').replace(
          /@\[(.*?)\]\((.*?)\)/gi,
          '@$2'
        );
      });

      const originalBody = feedbackValues.body_multiloc[locale] ?? '';
      const { translatedText, weglotData } = await weglotTranslateSubmission(
        originalBody,
        locale,
        appConfiguration?.data.attributes.settings.core.weglot_api_key
      );
      feedbackValues.body_multiloc = {
        ...feedbackValues.body_multiloc,
        [locale]: translatedText,
      };
      feedbackValues.weglot_data = weglotData;

      const onSuccess = () => {
        setFormValues(getEmptyFormValues());
        setProcessing(false);
        setSuccess(true);

        setTimeout(() => setSuccess(false), 6000);
      };

      const onError = () => {
        setProcessing(false);
        setError(true);
        setSuccess(false);
      };

      if (formType === 'new' && postId) {
        addOfficialFeedbackToIdea(
          { ideaId: postId, ...feedbackValues },
          {
            onSuccess,
            onError,
          }
        );
        trackEventByName(tracks.officialFeedbackGiven, {
          location: isPage('admin', location.pathname)
            ? 'Admin/idea manager'
            : 'Citizen/idea page',
        });
      }

      if (formType === 'edit' && !isNilOrError(feedback) && onClose) {
        updateIdeaOfficialFeedback(
          { id: feedback.id, requestBody: feedbackValues },
          {
            onSuccess: () => {
              onSuccess();
              onClose();
            },
            onError,
          }
        );
      }
    }
  };

  const handleOnSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    submit();
  };

  const errorMessage = error ? formatMessage(messages.updateButtonError) : null;
  const successMessage = success
    ? formatMessage(messages.updateMessageSuccess)
    : null;

  const submitLabel =
    formType === 'edit' ? (
      <FormattedMessage {...messages.updateButtonSaveEditForm} />
    ) : (
      <FormattedMessage {...messages.publishButtonText} />
    );

  if (selectedLocale && !isNilOrError(tenantLocales) && isPanel) {
    // With several languages the text sits under the language bar of its frame.
    const framed = tenantLocales.length > 1;
    const bodyTextArea = (
      <MentionsTextArea
        name="official-feedback-form-mentions-textarea"
        locale={selectedLocale}
        ariaLabel={formatMessage(messages.officialUpdateBody)}
        value={formValues.bodyMultiloc[selectedLocale] ?? ''}
        onChange={handleBodyOnChange}
        placeholder={formatMessage(messages.addOfficalUpdate)}
        rows={3}
        border={
          framed
            ? 'none'
            : 'var(--gv-border-width-1) solid var(--gv-border-control)'
        }
        borderRadius={framed ? '0' : 'var(--gv-radius-8)'}
        padding={
          framed
            ? 'var(--gv-space-10) var(--gv-space-12)'
            : 'var(--gv-space-8) var(--gv-space-10)'
        }
        color={panelTextAreaStyle.color}
        fontSize={panelTextAreaStyle.fontSize}
        fontWeight={panelTextAreaStyle.fontWeight}
        lineHeight={panelTextAreaStyle.lineHeight}
        background={framed ? 'transparent' : 'var(--gv-surface-panel)'}
      />
    );

    return (
      <div
        className={`${panelStyles.form} ${className ?? ''}`}
        data-testid="official-feedback-form"
      >
        <div id="official-feedback-form" className={panelStyles.form}>
          {framed ? (
            <TranslatedFrame
              aria-label={formatMessage(messages.officialUpdateBody)}
              languages={tenantLocales.map((option) => ({
                id: option,
                name: appLocalePairs[option],
                done: hasText(formValues.bodyMultiloc[option]),
              }))}
              selectedLanguage={selectedLocale}
              onLanguageChange={(id) => {
                const option = tenantLocales.find((option) => option === id);
                if (option) handleOnLocaleChange(option);
              }}
              hasText={tenantLocales.some((option) =>
                hasText(formValues.bodyMultiloc[option])
              )}
            >
              {bodyTextArea}
            </TranslatedFrame>
          ) : (
            bodyTextArea
          )}

          <MultilocTextField
            aria-label={formatMessage(messages.officialUpdateAuthor)}
            valueMultiloc={formValues.authorMultiloc}
            onChange={(authorMultiloc, authorLocale) =>
              handleAuthorOnChange(
                authorMultiloc[authorLocale] ?? '',
                authorLocale
              )
            }
            placeholder={formatMessage(messages.officialNamePlaceholder)}
          />
        </div>

        {errorMessage && <Banner tone="error">{errorMessage}</Banner>}

        <div className={panelStyles.formActions}>
          {successMessage && (
            <p className={panelStyles.success}>{successMessage}</p>
          )}
          {onClose && (
            <Button variant="secondary" size={32} onPress={onClose}>
              <FormattedMessage {...messages.cancel} />
            </Button>
          )}
          <Button
            variant="secondary"
            size={32}
            onPress={submit}
            isDisabled={!validate()}
            isPending={processing}
          >
            {submitLabel}
          </Button>
        </div>
      </div>
    );
  }

  if (selectedLocale && !isNilOrError(tenantLocales)) {
    return (
      <Container
        className={className || ''}
        data-testid="official-feedback-form"
      >
        <Section id="official-feedback-form">
          <FormLabel>
            <Box
              width="100%"
              display="flex"
              gap="8px"
              flexWrap="wrap"
              justifyContent="space-between"
            >
              <Box my="auto">
                {formType === 'new' && (
                  <Title variant="h2" fontSize="m" color="tenantText" m="0">
                    <FormattedMessage {...messages.addOfficalUpdate} />
                  </Title>
                )}
              </Box>
              <Box my="auto">
                <StyledLocaleSwitcher
                  locales={tenantLocales}
                  selectedLocale={selectedLocale}
                  onSelectedLocaleChange={handleOnLocaleChange}
                  values={formValues as any}
                />
              </Box>
            </Box>
          </FormLabel>

          <StyledMentionsTextArea
            name="official-feedback-form-mentions-textarea"
            locale={selectedLocale}
            ariaLabel={formatMessage(messages.officialUpdateBody)}
            // TODO: Fix this the next time the file is edited.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            value={formValues.bodyMultiloc?.[selectedLocale] || ''}
            onChange={handleBodyOnChange}
            placeholder={formatMessage(messages.textAreaPlaceholder)}
            rows={8}
            padding="12px"
            fontSize={`${fontSizes.base}px`}
            background="#fff"
          />

          <StyledInput
            type="text"
            locale={selectedLocale}
            // TODO: Fix this the next time the file is edited.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            value={formValues.authorMultiloc?.[selectedLocale] || ''}
            onChange={handleAuthorOnChange}
            placeholder={formatMessage(messages.officialNamePlaceholder)}
            ariaLabel={formatMessage(messages.officialUpdateAuthor)}
          />
        </Section>

        <StyledError text={errorMessage} marginTop="0px" />

        <ButtonContainer>
          <SubmitButton
            className="e2e-official-feedback-form-submit-button"
            bgColor={formType === 'edit' ? colors.primary : colors.error}
            icon="pen"
            textColor="white"
            fullWidth={formType === 'new'}
            onClick={handleOnSubmit}
            disabled={!validate()}
            processing={processing}
          >
            {submitLabel}
          </SubmitButton>

          {successMessage && <SuccessMessage>{successMessage}</SuccessMessage>}

          {onClose && (
            <CancelButton
              buttonStyle="secondary-outlined"
              onClick={onClose}
              textColor={formType === 'edit' ? colors.primary : colors.error}
            >
              <FormattedMessage {...messages.cancel} />
            </CancelButton>
          )}
        </ButtonContainer>
      </Container>
    );
  }

  return null;
};

export default OfficialFeedbackForm;
