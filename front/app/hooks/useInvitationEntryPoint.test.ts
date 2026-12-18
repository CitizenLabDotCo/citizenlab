import { customPagesData } from 'api/custom_pages/__mocks__/useCustomPages';
import { ICustomPageData, TCustomPageCode } from 'api/custom_pages/types';

import { PopupEntryPoint } from 'utils/ideaSource';
import { renderHook } from 'utils/testUtils/rtl';

import useInvitationEntryPoint from './useInvitationEntryPoint';

let mockPathname = '/en';
let mockParams: { slug?: string; pageSlug?: string } = {};
let mockPages: Record<string, ICustomPageData> = {};

jest.mock('utils/router', () => ({
  ...jest.requireActual('utils/router'),
  useLocation: () => ({ pathname: mockPathname }),
  useParams: () => mockParams,
}));

jest.mock('api/custom_pages/useCustomPageBySlug', () =>
  jest.fn((slug?: string) => ({
    data: slug && slug in mockPages ? { data: mockPages[slug] } : undefined,
  }))
);

const makePage = (
  code: TCustomPageCode,
  projectId: string | null = null
): ICustomPageData => ({
  ...customPagesData[0],
  attributes: {
    ...customPagesData[0].attributes,
    code,
    project_id: projectId,
  },
});

interface Case {
  name: string;
  pathname: string;
  params: { slug?: string; pageSlug?: string };
  pages: Record<string, ICustomPageData>;
  expected: PopupEntryPoint | undefined;
}

describe('useInvitationEntryPoint', () => {
  it.each<Case>([
    {
      name: 'the homepage',
      pathname: '/en',
      params: {},
      pages: {},
      expected: 'popup_homepage',
    },
    {
      name: 'a custom page',
      pathname: '/en/pages/our-plans',
      params: { slug: 'our-plans' },
      pages: { 'our-plans': makePage('custom') },
      expected: 'popup_custom_page',
    },
    {
      name: 'the about page',
      pathname: '/en/pages/about',
      params: { slug: 'about' },
      pages: { about: makePage('about') },
      expected: 'popup_custom_page',
    },
    {
      name: "a project's page at its own address",
      pathname: '/en/pages/our-plans',
      params: { slug: 'our-plans' },
      pages: { 'our-plans': makePage('custom', 'project-id') },
      expected: 'popup_project_custom_page',
    },
    {
      name: "a project's page at the project's address",
      pathname: '/en/projects/park/pages/our-plans',
      params: { slug: 'park', pageSlug: 'our-plans' },
      pages: { 'our-plans': makePage('custom', 'project-id') },
      expected: 'popup_project_custom_page',
    },
    {
      name: 'a policy page',
      pathname: '/en/pages/privacy-policy',
      params: { slug: 'privacy-policy' },
      pages: { 'privacy-policy': makePage('privacy-policy') },
      expected: undefined,
    },
    {
      name: 'a page that has not loaded',
      pathname: '/en/pages/our-plans',
      params: { slug: 'our-plans' },
      pages: {},
      expected: undefined,
    },
    {
      // The project's slug is not looked up as a page's.
      name: 'a project page',
      pathname: '/en/projects/park',
      params: { slug: 'park' },
      pages: { park: makePage('custom') },
      expected: undefined,
    },
  ])(
    'gives the popup $expected on $name',
    ({ pathname, params, pages, expected }) => {
      mockPathname = pathname;
      mockParams = params;
      mockPages = pages;

      const { result } = renderHook(() => useInvitationEntryPoint('popup'));

      expect(result.current).toBe(expected);
    }
  );

  it('gives the block its own value for the same page', () => {
    mockPathname = '/en/pages/our-plans';
    mockParams = { slug: 'our-plans' };
    mockPages = { 'our-plans': makePage('custom', 'project-id') };

    const { result } = renderHook(() =>
      useInvitationEntryPoint('content_builder_widget')
    );

    expect(result.current).toBe('content_builder_widget_project_custom_page');
  });
});
