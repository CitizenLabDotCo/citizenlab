// Shared widgets
import AboutBox, {
  aboutBoxTitle,
} from 'components/admin/ContentBuilder/Widgets/AboutBox';
import AccordionMultiloc, {
  accordionMultilocTitle,
} from 'components/admin/ContentBuilder/Widgets/AccordionMultiloc';
import Areas, {
  areasTitle,
} from 'components/admin/ContentBuilder/Widgets/Areas';
import ButtonMultiloc, {
  buttonMultilocTitle,
} from 'components/admin/ContentBuilder/Widgets/ButtonMultiloc';
import CallToAction, {
  callToActionTitle,
} from 'components/admin/ContentBuilder/Widgets/CallToAction';
import CommunityMonitorCTA, {
  communityMonitorCTATitle,
} from 'components/admin/ContentBuilder/Widgets/CommunityMonitorCTA';
import CustomPages, {
  customPagesTitle,
} from 'components/admin/ContentBuilder/Widgets/CustomPages';
import EventsList, {
  eventsListTitle,
} from 'components/admin/ContentBuilder/Widgets/Events';
import FinishedOrArchived, {
  finishedOrArchivedTitle,
} from 'components/admin/ContentBuilder/Widgets/FinishedOrArchived';
import FollowedItems, {
  followedItemsTitle,
} from 'components/admin/ContentBuilder/Widgets/FollowedItems';
import HtmlBlockMultiloc, {
  htmlBlockMultilocTitle,
} from 'components/admin/ContentBuilder/Widgets/HtmlBlockMultiloc';
import IframeMultiloc, {
  iframeTitle,
} from 'components/admin/ContentBuilder/Widgets/IframeMultiloc';
import ImageMultiloc, {
  imageMultilocTitle,
} from 'components/admin/ContentBuilder/Widgets/ImageMultiloc';
import OpenToParticipation, {
  openToParticipationTitle,
} from 'components/admin/ContentBuilder/Widgets/OpenToParticipation';
import Published, {
  publishedTitle,
} from 'components/admin/ContentBuilder/Widgets/Published';
import Selection, {
  selectionTitle,
} from 'components/admin/ContentBuilder/Widgets/Selection';
import Spotlight, {
  spotlightTitle,
} from 'components/admin/ContentBuilder/Widgets/Spotlight';
import ThemedCityAmbitions, {
  themedCityAmbitionsTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedCityAmbitions';
import ThemedClosingSoon, {
  themedClosingSoonTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedClosingSoon';
import ThemedDivider, {
  themedDividerTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedDivider';
import ThemedFaq, {
  themedFaqTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedFaq';
import ThemedHowItWorks, {
  themedHowItWorksTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedHowItWorks';
import ThemedImpactStats, {
  themedImpactStatsTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats';
import ThemedLeaderLetter, {
  themedLeaderLetterTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedLeaderLetter';
import ThemedLeaderPortrait, {
  themedLeaderPortraitTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedLeaderPortrait';
import ThemedStoryOfTheMonth, {
  themedStoryOfTheMonthTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedStoryOfTheMonth';
import ThemedWaysToParticipate, {
  themedWaysToParticipateTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedWaysToParticipate';
import ThemedYouSaidWeDid, {
  themedYouSaidWeDidTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedYouSaidWeDid';
import ThreeColumn, {
  threeColumnTitle,
} from 'components/admin/ContentBuilder/Widgets/ThreeColumn';
import TwoColumn, {
  twoColumnTitle,
} from 'components/admin/ContentBuilder/Widgets/TwoColumn';
import VideoEmbed, {
  videoEmbedTitle,
} from 'components/admin/ContentBuilder/Widgets/VideoEmbed';
import WhiteSpace, {
  whiteSpaceTitle,
} from 'components/admin/ContentBuilder/Widgets/WhiteSpace';
import FolderFiles, {
  folderFilesTitle,
} from 'components/DescriptionBuilder/Widgets/FolderFiles';
import FolderTitle, {
  folderTitleTitle,
} from 'components/DescriptionBuilder/Widgets/FolderTitle';
import InfoWithAccordions, {
  infoWithAccordionsTitle,
} from 'components/DescriptionBuilder/Widgets/InfoWithAccordions';

import { MessageDescriptor } from 'utils/cl-intl';

// Homepage builder widgets
import Proposals from './_deprecated/Proposals';
import Events, { eventsTitle } from './Events';
import HomepageBanner, { homepageBannerTitle } from './HomepageBanner';
import ProjectsAndFoldersLegacy, {
  projectsAndFoldersLegacyTitle,
} from './ProjectsAndFoldersLegacy';
import TextMultiloc, { textMultilocTitle } from './TextMultiloc';

export const WIDGETS = {
  // Shared widgets
  AccordionMultiloc,
  ButtonMultiloc,
  HtmlBlockMultiloc,
  IframeMultiloc,
  ImageMultiloc,
  ThreeColumn,
  TwoColumn,
  WhiteSpace,
  Published,
  Selection,
  Spotlight,
  EventsList,
  ThemedDivider,
  ThemedImpactStats,
  ThemedClosingSoon,
  ThemedLeaderPortrait,
  ThemedLeaderLetter,
  ThemedCityAmbitions,
  ThemedWaysToParticipate,
  ThemedStoryOfTheMonth,
  ThemedFaq,
  ThemedHowItWorks,
  ThemedYouSaidWeDid,

  // Homepage builder widgets
  Areas,
  CallToAction,
  CommunityMonitorCTA,
  CustomPages,
  Events,
  FollowedItems,
  FinishedOrArchived,
  HomepageBanner,
  OpenToParticipation,
  ProjectsAndFoldersLegacy,
  TextMultiloc,
  VideoEmbed,

  // RENAMED (TODO rename in migration)
  Highlight: CallToAction,
  Projects: ProjectsAndFoldersLegacy,

  // DEPRECATED (TODO remove in migration)
  Proposals,

  // Folder description builder widgets
  FolderTitle,
  FolderFiles,

  // Project description builder widgets
  InfoWithAccordions,
  AboutBox,
};

type WidgetName = keyof typeof WIDGETS;

export const WIDGET_TITLES: Record<WidgetName, MessageDescriptor> = {
  // Shared widgets
  AccordionMultiloc: accordionMultilocTitle,
  ButtonMultiloc: buttonMultilocTitle,
  HtmlBlockMultiloc: htmlBlockMultilocTitle,
  IframeMultiloc: iframeTitle,
  ImageMultiloc: imageMultilocTitle,
  ThreeColumn: threeColumnTitle,
  TwoColumn: twoColumnTitle,
  WhiteSpace: whiteSpaceTitle,
  Published: publishedTitle,
  Selection: selectionTitle,
  Spotlight: spotlightTitle,
  EventsList: eventsListTitle,
  ThemedDivider: themedDividerTitle,
  ThemedImpactStats: themedImpactStatsTitle,
  ThemedClosingSoon: themedClosingSoonTitle,
  ThemedLeaderPortrait: themedLeaderPortraitTitle,
  ThemedLeaderLetter: themedLeaderLetterTitle,
  ThemedCityAmbitions: themedCityAmbitionsTitle,
  ThemedWaysToParticipate: themedWaysToParticipateTitle,
  ThemedStoryOfTheMonth: themedStoryOfTheMonthTitle,
  ThemedFaq: themedFaqTitle,
  ThemedHowItWorks: themedHowItWorksTitle,
  ThemedYouSaidWeDid: themedYouSaidWeDidTitle,

  // Homepage builder widgets
  Areas: areasTitle,
  CallToAction: callToActionTitle,
  CommunityMonitorCTA: communityMonitorCTATitle,
  CustomPages: customPagesTitle,
  Events: eventsTitle,
  FollowedItems: followedItemsTitle,
  FinishedOrArchived: finishedOrArchivedTitle,
  HomepageBanner: homepageBannerTitle,
  OpenToParticipation: openToParticipationTitle,
  ProjectsAndFoldersLegacy: projectsAndFoldersLegacyTitle,
  TextMultiloc: textMultilocTitle,
  VideoEmbed: videoEmbedTitle,

  // RENAMED
  Highlight: callToActionTitle,
  Projects: projectsAndFoldersLegacyTitle,

  // DEPRECATED
  Proposals: callToActionTitle,

  // Folder description builder widgets
  FolderTitle: folderTitleTitle,
  FolderFiles: folderFilesTitle,

  // Project description builder widgets
  InfoWithAccordions: infoWithAccordionsTitle,
  AboutBox: aboutBoxTitle,
};

const WIDGETS_WITH_CHILDREN = new Set<string>([
  'TwoColumn',
  'ThreeColumn',
  'AccordionMultiloc',
  'InfoWithAccordions',
] satisfies WidgetName[]);

export const hasChildren = (nodeName: string) => {
  return WIDGETS_WITH_CHILDREN.has(nodeName);
};

const WIDGETS_WITHOUT_POINTER_EVENTS = new Set<string>([
  // Shared widgets
  'ButtonMultiloc',
  'IframeMultiloc',
  'Published',
  'Selection',
  'Spotlight',
  'ThemedClosingSoon',
  'ThemedLeaderPortrait',
  'ThemedWaysToParticipate',
  'ThemedStoryOfTheMonth',
  'ThemedFaq',

  // Homepage builder widgets
  'Areas',
  'CallToAction',
  'CommunityMonitorCTA',
  'CustomPages',
  'Events',
  'FollowedItems',
  'FinishedOrArchived',
  'HomepageBanner',
  'OpenToParticipation',
  'ProjectsAndFoldersLegacy',
  'VideoEmbed',

  // RENAMED
  'Projects',
  'Highlight',

  // Folder description builder widgets
  'FolderTitle',
  'FolderFiles',

  // Project description builder widgets
  'AboutBox',
] satisfies WidgetName[]);

export const hasNoPointerEvents = (nodeName: string) => {
  return WIDGETS_WITHOUT_POINTER_EVENTS.has(nodeName);
};
