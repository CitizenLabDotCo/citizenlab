import React from 'react';

import Button from 'design-system/Button';
import Divider from 'design-system/Divider';
import EmptyState from 'design-system/EmptyState';
import IconButton from 'design-system/IconButton';

import { ICustomPageData, TCustomPageCode } from 'api/custom_pages/types';
import useCustomPages from 'api/custom_pages/useCustomPages';
import useDeleteCustomPage from 'api/custom_pages/useDeleteCustomPage';
import { INavbarItem } from 'api/navbar/types';
import useAddNavbarItem from 'api/navbar/useAddNavbarItem';
import useNavbarItems from 'api/navbar/useNavbarItems';
import { MAX_NAVBAR_ITEMS } from 'api/navbar/util';

import useFeatureFlag from 'hooks/useFeatureFlag';

import PagesMenuTabs from 'containers/Admin/pagesAndMenu/components/PagesMenuTabs';
import SectionFormWrapper from 'containers/Admin/pagesAndMenu/components/SectionFormWrapper';
import customPageMessages from 'containers/Admin/pagesAndMenu/containers/CustomPages/messages';
import pagesAndMenuMessages from 'containers/Admin/pagesAndMenu/messages';
import { ADMIN_PAGES_MENU_PATH } from 'containers/Admin/pagesAndMenu/routes';

import T from 'components/T';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './PagesTab.module.css';
import RemovedDefaultItemRow from './RemovedDefaultItemRow';

// Policy pages (terms, privacy, cookie) are managed in Settings, not here.
const FIXED_PAGES_SET = new Set<TCustomPageCode>([
  'terms-and-conditions',
  'privacy-policy',
  'cookie-policy',
]);
const isNotFixedPage = (page: ICustomPageData) =>
  !FIXED_PAGES_SET.has(page.attributes.code);

const PagesTab = () => {
  const { formatMessage } = useIntl();
  const { data: pages } = useCustomPages();
  const { mutate: deleteCustomPage } = useDeleteCustomPage();
  const {
    mutate: addNavbarItem,
    isPending: isAdding,
    variables: addedItem,
  } = useAddNavbarItem();
  // Full titles: they are posted back when the item is added to the menu.
  const { data: navbarItems } = useNavbarItems({ truncateTitles: false });
  const { data: removedDefaultItems } = useNavbarItems({
    onlyRemovedDefaultItems: true,
    truncateTitles: false,
  });

  const canCreateCustomPages = useFeatureFlag({
    name: 'pages',
    onlyCheckAllowed: true,
  });

  if (!pages) {
    return null;
  }

  const customPages = pages.data.filter(isNotFixedPage);
  const navbarIsFull = (navbarItems?.data.length ?? 0) >= MAX_NAVBAR_ITEMS;

  const handleClickDelete = (pageId: string) => () => {
    if (window.confirm(formatMessage(messages.deletePageConfirmation))) {
      deleteCustomPage(pageId);
    }
  };

  const handleAdd = (navbarItem: INavbarItem) => {
    addNavbarItem({
      type: 'default_item',
      navbarCode: navbarItem.attributes.code,
      navbarId: navbarItem.id,
      titleMultiloc: navbarItem.attributes.title_multiloc,
      slug: navbarItem.attributes.slug,
    });
  };

  // Removed default items are unsaved, so their id is null: match on code.
  const isAddingItem = (navbarItem: INavbarItem) =>
    isAdding &&
    addedItem.type === 'default_item' &&
    addedItem.navbarCode === navbarItem.attributes.code;

  return (
    <PagesMenuTabs activeTab="pages">
      <SectionFormWrapper
        title={formatMessage(messages.pagesTitle)}
        subtitle={formatMessage(messages.pagesSubtitle)}
        rightSideCTA={
          // Product tours anchor on this class; the design-system Button takes none.
          <span className="intercom-admin-pages-menu-add-page">
            <Button
              variant="primary"
              icon="plus-16"
              id="create-custom-page"
              href={`${ADMIN_PAGES_MENU_PATH}/pages/new`}
              disabledReason={
                canCreateCustomPages
                  ? undefined
                  : formatMessage(
                      customPageMessages.contactGovSuccessToAccessPages
                    )
              }
            >
              {formatMessage(messages.newCustomPage)}
            </Button>
          </span>
        }
      >
        <div>
          {/* Wait for the navbar items: until then we can't tell if it is full. */}
          {navbarItems &&
            removedDefaultItems?.data.map((navbarItem) => (
              <RemovedDefaultItemRow
                key={navbarItem.attributes.code}
                navbarItem={navbarItem}
                onAdd={handleAdd}
                isPending={isAddingItem(navbarItem)}
                // One add at a time: each one changes the item count.
                isDisabled={isAdding && !isAddingItem(navbarItem)}
                disabledReason={
                  navbarIsFull
                    ? formatMessage(pagesAndMenuMessages.navBarMaxItems, {
                        max: MAX_NAVBAR_ITEMS,
                      })
                    : undefined
                }
              />
            ))}
        </div>
        {customPages.length === 0 ? (
          <EmptyState>{formatMessage(messages.noPages)}</EmptyState>
        ) : (
          <div>
            {customPages.map((page) => (
              <React.Fragment key={page.id}>
                <div className={styles.row}>
                  <p className={styles.title}>
                    <T value={page.attributes.title_multiloc} />
                  </p>
                  <div className={styles.actions}>
                    <IconButton
                      icon="square-pen-16"
                      aria-label={formatMessage(messages.editPage)}
                      href={`${ADMIN_PAGES_MENU_PATH}/pages/${page.id}/settings`}
                    />
                    <IconButton
                      icon="eye-16"
                      aria-label={formatMessage(messages.viewPage)}
                      href={`/pages/${page.attributes.slug}`}
                      target="_blank"
                    />
                    <IconButton
                      icon="trash-2-16"
                      aria-label={formatMessage(messages.deletePage)}
                      onPress={handleClickDelete(page.id)}
                    />
                  </div>
                </div>
                <Divider />
              </React.Fragment>
            ))}
          </div>
        )}
      </SectionFormWrapper>
    </PagesMenuTabs>
  );
};

export default PagesTab;
