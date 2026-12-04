import React from 'react';

import useFeatureFlag from 'hooks/useFeatureFlag';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import LibraryBlocksSection from 'components/admin/ContentBuilder/Toolbox/LibraryBlocksSection';
import Section from 'components/admin/ContentBuilder/Toolbox/Section';
import AboutBox from 'components/admin/ContentBuilder/Widgets/AboutBox';
import AccordionMultiloc from 'components/admin/ContentBuilder/Widgets/AccordionMultiloc';
import ButtonMultiloc from 'components/admin/ContentBuilder/Widgets/ButtonMultiloc';
import FileAttachment from 'components/admin/ContentBuilder/Widgets/FileAttachment';
import HtmlBlockMultiloc from 'components/admin/ContentBuilder/Widgets/HtmlBlockMultiloc';
import IframeMultiloc from 'components/admin/ContentBuilder/Widgets/IframeMultiloc';
import ImageMultiloc from 'components/admin/ContentBuilder/Widgets/ImageMultiloc';
import ImageTextCards from 'components/admin/ContentBuilder/Widgets/ImageTextCards';
import PageLink from 'components/admin/ContentBuilder/Widgets/PageLink';
import TextMultiloc from 'components/admin/ContentBuilder/Widgets/TextMultiloc';
import ThreeColumn from 'components/admin/ContentBuilder/Widgets/ThreeColumn';
import TwoColumn from 'components/admin/ContentBuilder/Widgets/TwoColumn';
import WhiteSpace from 'components/admin/ContentBuilder/Widgets/WhiteSpace';
import messages from 'components/DescriptionBuilder/messages';
import InfoWithAccordions from 'components/DescriptionBuilder/Widgets/InfoWithAccordions';
import NewLabel from 'components/UI/NewLabel';

import { useIntl } from 'utils/cl-intl';

const DescriptionToolboxSections = () => {
  const { formatMessage } = useIntl();
  const isHtmlBlockMultilocEnabled = useFeatureFlag({
    name: 'html_block_in_content_builder',
  });
  const projectStaticPagesEnabled = useFeatureFlag({
    name: 'project_static_pages',
  });

  return (
    <>
      <LibraryBlocksSection />
      <Section>
        <DraggableElement
          id="e2e-draggable-image-text-cards"
          component={<ImageTextCards />}
          icon="section-image-text"
          label={formatMessage(messages.imageTextCards)}
        />
        <DraggableElement
          id="e2e-draggable-info-accordions"
          component={<InfoWithAccordions />}
          icon="section-info-accordion"
          label={formatMessage(messages.infoWithAccordions)}
        />
      </Section>
      <Section>
        <DraggableElement
          id="e2e-draggable-two-column"
          component={<TwoColumn columnLayout="1-1" />}
          icon="layout-2column-1"
          label={formatMessage(TwoColumn.craft.custom.title)}
        />
        <DraggableElement
          id="e2e-draggable-three-column"
          component={<ThreeColumn />}
          icon="layout-3column"
          label={formatMessage(ThreeColumn.craft.custom.title)}
        />
        <DraggableElement
          id="e2e-draggable-white-space"
          component={<WhiteSpace size="small" />}
          icon="layout-white-space"
          label={formatMessage(WhiteSpace.craft.custom.title)}
        />
      </Section>
      <Section>
        <DraggableElement
          id="e2e-draggable-text"
          component={<TextMultiloc />}
          icon="text"
          label={formatMessage(TextMultiloc.craft.custom.title)}
        />
        {isHtmlBlockMultilocEnabled ? (
          <DraggableElement
            id="e2e-draggable-html-block"
            component={<HtmlBlockMultiloc />}
            icon="code"
            label={formatMessage(HtmlBlockMultiloc.craft.custom.title)}
            labelSuffix={<NewLabel expiryDate={new Date('2027-02-19')} />}
          />
        ) : null}
        <DraggableElement
          id="e2e-draggable-button"
          component={
            <ButtonMultiloc
              text={{}}
              url={''}
              type={'primary'}
              alignment={'left'}
            />
          }
          icon="button"
          label={formatMessage(ButtonMultiloc.craft.custom.title)}
        />
        <DraggableElement
          id="e2e-draggable-file-attachment"
          component={<FileAttachment />}
          icon="paperclip"
          label={formatMessage(FileAttachment.craft.custom.title)}
        />
        {projectStaticPagesEnabled && (
          <DraggableElement
            id="e2e-draggable-page-link"
            component={<PageLink />}
            icon="file"
            label={formatMessage(PageLink.craft.custom.title)}
          />
        )}
        <DraggableElement
          id="e2e-draggable-image"
          component={<ImageMultiloc />}
          icon="image"
          label={formatMessage(ImageMultiloc.craft.custom.title)}
        />
        <DraggableElement
          id="e2e-draggable-iframe"
          component={
            <IframeMultiloc
              url=""
              height={500}
              tabletHeight={500}
              mobileHeight={500}
              hasError={false}
            />
          }
          icon="code"
          label={formatMessage(IframeMultiloc.craft.custom.title)}
        />
        <DraggableElement
          id="e2e-draggable-about-box"
          component={<AboutBox />}
          icon="info-solid"
          label={formatMessage(AboutBox.craft.custom.title)}
        />
        <DraggableElement
          id="e2e-draggable-accordion"
          component={<AccordionMultiloc title={{}} />}
          icon="accordion"
          label={formatMessage(AccordionMultiloc.craft.custom.title)}
        />
      </Section>
    </>
  );
};

export default DescriptionToolboxSections;
