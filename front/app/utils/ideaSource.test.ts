const SURVEY = '/en/projects/community-monitor/surveys/new/phase-1';
const OTHER_SURVEY = '/en/projects/park-plans/surveys/new/phase-2';

// The module keeps its state in memory, so each test starts from a fresh copy,
// as a page load would.
const loadModule = () => {
  let module: typeof import('./ideaSource') | undefined;
  jest.isolateModules(() => {
    module = jest.requireActual<typeof import('./ideaSource')>('./ideaSource');
  });
  if (!module) throw new Error('ideaSource did not load');

  return module;
};

const goTo = (path: string) => window.history.pushState({}, '', path);

const startVisit = (path: string, referrer = '') => {
  goTo(path);
  Object.defineProperty(document, 'referrer', {
    value: referrer,
    configurable: true,
  });

  const module = loadModule();
  module.captureLanding();
  return module;
};

describe('getIdeaSource', () => {
  describe('entry_point', () => {
    it('is a direct link when the page load starts on the survey', () => {
      const { getIdeaSource } = startVisit(SURVEY);

      expect(getIdeaSource(SURVEY).entry_point).toBe('direct_link');
    });

    it('is the platform when the page load starts on another page', () => {
      const { getIdeaSource } = startVisit('/en');
      goTo(SURVEY);

      expect(getIdeaSource(SURVEY).entry_point).toBe('platform');
    });

    it('ignores the language and a trailing slash when comparing pages', () => {
      const { getIdeaSource } = startVisit(
        '/projects/community-monitor/surveys/new/phase-1/'
      );

      expect(getIdeaSource(SURVEY).entry_point).toBe('direct_link');
    });

    it('is the embedded widget when the page load starts on the survey with the widget tag', () => {
      const { getIdeaSource } = startVisit(
        `${SURVEY}?answer_value=4&utm_source=widget`
      );

      expect(getIdeaSource(SURVEY).entry_point).toBe('embedded_widget');
    });

    it('is the platform when a widget led to another page than the survey', () => {
      const { getIdeaSource } = startVisit('/en?utm_source=widget');
      goTo(SURVEY);

      expect(getIdeaSource(SURVEY).entry_point).toBe('platform');
    });

    it('is the popup on the homepage when that popup was shown and clicked', () => {
      const module = startVisit('/en');
      module.notePopupShown('popup_homepage');
      module.notePopupClicked(SURVEY);

      expect(module.getIdeaSource(SURVEY).entry_point).toBe('popup_homepage');
    });

    it('is the popup after a vote when that popup was shown and clicked', () => {
      const module = startVisit('/en/projects/park-plans');
      module.notePopupShown('popup_after_vote');
      module.notePopupClicked(SURVEY);

      expect(module.getIdeaSource(SURVEY).entry_point).toBe('popup_after_vote');
    });

    it('is the preview when an admin opened the popup as a preview and clicked it', () => {
      const module = startVisit('/en/admin/community-monitor/settings/general');
      module.notePopupShown('popup_preview');
      module.notePopupClicked(SURVEY);

      expect(module.getIdeaSource(SURVEY).entry_point).toBe('popup_preview');
    });

    it('is the platform when a popup that was never noted as shown is clicked', () => {
      const module = startVisit('/en/admin/community-monitor/settings/general');
      module.notePopupClicked(SURVEY);

      expect(module.getIdeaSource(SURVEY).entry_point).toBe('platform');
    });

    it('is the widget on the homepage when that monitor block was clicked', () => {
      const module = startVisit('/en');
      module.noteWidgetClicked('content_builder_widget_homepage', SURVEY);

      expect(module.getIdeaSource(SURVEY).entry_point).toBe(
        'content_builder_widget_homepage'
      );
    });

    it('does not credit an invitation for a different survey', () => {
      const module = startVisit('/en');
      module.noteWidgetClicked('content_builder_widget_homepage', SURVEY);

      expect(module.getIdeaSource(OTHER_SURVEY).entry_point).toBe('platform');
    });
  });

  describe('referrer_domain', () => {
    it('is the host name of the site the visit came from', () => {
      const { getIdeaSource } = startVisit(
        '/en',
        'https://www.op-online.de/region/rodgau/artikel-123.html'
      );

      expect(getIdeaSource(SURVEY).referrer_domain).toBe('www.op-online.de');
    });

    it('is left out when the browser sent no referrer', () => {
      const { getIdeaSource } = startVisit('/en');

      expect(getIdeaSource(SURVEY).referrer_domain).toBeUndefined();
    });

    it('is left out when the referrer is our own domain', () => {
      const { getIdeaSource } = startVisit(
        '/en',
        `${window.location.origin}/en/projects/park-plans`
      );

      expect(getIdeaSource(SURVEY).referrer_domain).toBeUndefined();
    });
  });
});
