import React from 'react';

import Menu, { MenuItem, MenuTrigger } from '../Menu';
import {
  LanguageCount,
  LanguagePicker,
  TranslationLanguage,
} from '../TranslatedField';

import RichTextToolbar, { RichTextToolbarButton } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Forms/Rich text toolbar',
  component: RichTextToolbar,
  args: { 'aria-label': 'Formatting', children: null },
} satisfies Meta<typeof RichTextToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

const languages: TranslationLanguage[] = [
  { id: 'en', name: 'English', code: 'en', done: true },
  { id: 'nl-BE', name: 'Nederlands (België)', code: 'nl-BE', done: false },
  { id: 'fr-BE', name: 'Français (Belgique)', code: 'fr-BE', done: false },
];

export const Default: Story = {
  render: () => (
    <div style={{ width: 442 }}>
      <RichTextToolbar aria-label="Formatting">
        <RichTextToolbarButton
          icon="bold-14"
          aria-label="Bold"
          isSelected={false}
        />
        <RichTextToolbarButton
          icon="italic-14"
          aria-label="Italic"
          isSelected={false}
        />
        <RichTextToolbarButton
          icon="list-14"
          aria-label="List"
          isSelected={false}
        />
        <RichTextToolbarButton icon="link-14" aria-label="Link" />
        <RichTextToolbarButton icon="image-14" aria-label="Image" />
        <RichTextToolbarButton icon="square-play-14" aria-label="Video" />
      </RichTextToolbar>
    </div>
  ),
};

export const ButtonVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <RichTextToolbarButton
        icon="bold-14"
        aria-label="Bold"
        isSelected={false}
      />
      <RichTextToolbarButton icon="bold-14" aria-label="Bold" isSelected />
    </div>
  ),
};

// Every tool the description editor offers. Heading and alignment are menus;
// ordered list and remove formatting show text until Figma draws their icons.
export const AllTools: Story = {
  render: () => (
    <div style={{ width: 442 }}>
      <RichTextToolbar aria-label="Formatting">
        <MenuTrigger>
          <RichTextToolbarButton
            icon="pilcrow-14"
            aria-label="Normal text"
            hasMenu
          />
          <Menu selectionMode="single" selectedKeys={new Set(['normal'])}>
            <MenuItem id="title">Title</MenuItem>
            <MenuItem id="subtitle">Subtitle</MenuItem>
            <MenuItem id="normal">Normal</MenuItem>
          </Menu>
        </MenuTrigger>
        <RichTextToolbarButton
          icon="bold-14"
          aria-label="Bold"
          isSelected={false}
        />
        <RichTextToolbarButton
          icon="italic-14"
          aria-label="Italic"
          isSelected={false}
        />
        <RichTextToolbarButton icon="link-14" aria-label="Add link" />
        <RichTextToolbarButton
          icon="rectangle-horizontal-14"
          aria-label="Add button"
        />
        <MenuTrigger>
          <RichTextToolbarButton
            icon="align-left-14"
            aria-label="Align left"
            hasMenu
          />
          <Menu selectionMode="single" selectedKeys={new Set(['left'])}>
            <MenuItem id="left">Align left</MenuItem>
            <MenuItem id="center">Center text</MenuItem>
            <MenuItem id="right">Align right</MenuItem>
          </Menu>
        </MenuTrigger>
        <RichTextToolbarButton
          icon="list-ordered-14"
          aria-label="Ordered list"
          isSelected={false}
        />
        <RichTextToolbarButton
          icon="list-14"
          aria-label="Unordered list"
          isSelected={false}
        />
        <RichTextToolbarButton icon="image-14" aria-label="Upload image" />
        <RichTextToolbarButton icon="square-play-14" aria-label="Add video" />
        <RichTextToolbarButton
          icon="remove-formatting-14"
          aria-label="Remove formatting"
        />
      </RichTextToolbar>
    </div>
  ),
};

export const TextButtonVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <RichTextToolbarButton
        text="1."
        aria-label="Ordered list"
        isSelected={false}
      />
      <RichTextToolbarButton text="1." aria-label="Ordered list" isSelected />
      <RichTextToolbarButton text="Normal" hasMenu />
    </div>
  ),
};

// A translated editor: the language picker opens the toolbar and the count of
// languages done closes it. Only the tools wrap when the row is too narrow.
export const WithLanguage: Story = {
  render: () => (
    <div style={{ width: 442 }}>
      <RichTextToolbar
        aria-label="Formatting"
        start={
          <LanguagePicker
            variant="toolbar"
            aria-label="Description"
            languages={languages}
            selectedLanguage="nl-BE"
            onLanguageChange={() => undefined}
          />
        }
        end={<LanguageCount languages={languages} hasText />}
      >
        <RichTextToolbarButton
          icon="bold-14"
          aria-label="Bold"
          isSelected={false}
        />
        <RichTextToolbarButton
          icon="italic-14"
          aria-label="Italic"
          isSelected={false}
        />
        <RichTextToolbarButton icon="link-14" aria-label="Link" />
        <RichTextToolbarButton
          icon="list-14"
          aria-label="List"
          isSelected={false}
        />
        <RichTextToolbarButton icon="image-14" aria-label="Image" />
        <RichTextToolbarButton icon="square-play-14" aria-label="Video" />
      </RichTextToolbar>
    </div>
  ),
};

// A translated editor with every tool: the picker and the count take a row of
// their own, so the tools never wrap around them. Shown at 512 and 586.
export const WithLanguageFullToolbar: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {[512, 586].map((width) => (
        <div key={width} style={{ width }}>
          <RichTextToolbar
            aria-label="Formatting"
            stacked
            start={
              <LanguagePicker
                variant="toolbar"
                aria-label="Description"
                languages={languages}
                selectedLanguage="nl-BE"
                onLanguageChange={() => undefined}
              />
            }
            end={<LanguageCount languages={languages} hasText />}
          >
            <MenuTrigger>
              <RichTextToolbarButton
                icon="pilcrow-14"
                aria-label="Normal text"
                hasMenu
              />
              <Menu selectionMode="single" selectedKeys={new Set(['normal'])}>
                <MenuItem id="title">Title</MenuItem>
                <MenuItem id="subtitle">Subtitle</MenuItem>
                <MenuItem id="normal">Normal</MenuItem>
              </Menu>
            </MenuTrigger>
            <RichTextToolbarButton
              icon="bold-14"
              aria-label="Bold"
              isSelected={false}
            />
            <RichTextToolbarButton
              icon="italic-14"
              aria-label="Italic"
              isSelected={false}
            />
            <RichTextToolbarButton icon="link-14" aria-label="Add link" />
            <RichTextToolbarButton
              icon="rectangle-horizontal-14"
              aria-label="Add button"
            />
            <MenuTrigger>
              <RichTextToolbarButton
                icon="align-left-14"
                aria-label="Align left"
                hasMenu
              />
              <Menu selectionMode="single" selectedKeys={new Set(['left'])}>
                <MenuItem id="left">Align left</MenuItem>
                <MenuItem id="center">Center text</MenuItem>
                <MenuItem id="right">Align right</MenuItem>
              </Menu>
            </MenuTrigger>
            <RichTextToolbarButton
              icon="list-ordered-14"
              aria-label="Ordered list"
              isSelected={false}
            />
            <RichTextToolbarButton
              icon="list-14"
              aria-label="Unordered list"
              isSelected={false}
            />
            <RichTextToolbarButton icon="image-14" aria-label="Upload image" />
            <RichTextToolbarButton
              icon="square-play-14"
              aria-label="Add video"
            />
            <RichTextToolbarButton
              icon="remove-formatting-14"
              aria-label="Remove formatting"
            />
          </RichTextToolbar>
        </div>
      ))}
    </div>
  ),
};

// The text style menu shows the style in use: the paragraph mark for normal
// text, the level for a title or a subtitle.
export const TextStyleIcons: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <RichTextToolbarButton
        icon="pilcrow-14"
        aria-label="Normal text"
        hasMenu
      />
      <RichTextToolbarButton icon="heading-1-14" aria-label="Title" hasMenu />
      <RichTextToolbarButton
        icon="heading-2-14"
        aria-label="Subtitle"
        hasMenu
      />
    </div>
  ),
};
