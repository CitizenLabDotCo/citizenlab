import React from 'react';

import Quill from 'quill';

import { configureQuill } from 'components/UI/QuillEditor/configureQuill';

import { render, screen } from 'utils/testUtils/rtl';

import QuillEditedContent from '.';

describe('QuillEditedContent component', () => {
  it('Should change tabIndex on children properly', () => {
    // multiple rerenders to simulate a user showing/hiding the contentnt multiple times

    const { rerender } = render(
      <QuillEditedContent disableTabbing={true}>
        <a href="www.google.com">link</a>
        <button>button</button>
        <iframe title="youtube embed">
          <div>iframe content</div>
        </iframe>
      </QuillEditedContent>
    );

    rerender(
      <QuillEditedContent disableTabbing={false}>
        <a href="www.google.com">link</a>
        <button>button</button>
        <iframe title="youtube embed">
          <div>iframe content</div>
        </iframe>
      </QuillEditedContent>
    );

    expect(screen.getByRole('link')).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('button')).toHaveAttribute('tabindex', '0');
    expect(screen.getByTitle('youtube embed')).toHaveAttribute('tabindex', '0');

    rerender(
      <QuillEditedContent disableTabbing={true}>
        <a href="www.google.com">link</a>
        <button>button</button>
        <iframe title="youtube embed">
          <div>iframe content</div>
        </iframe>
      </QuillEditedContent>
    );

    expect(screen.getByRole('link')).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button')).toHaveAttribute('tabindex', '-1');
    expect(screen.getByTitle('youtube embed')).toHaveAttribute(
      'tabindex',
      '-1'
    );

    rerender(
      <QuillEditedContent disableTabbing={false}>
        <a href="www.google.com">link</a>
        <button>button</button>
        <iframe title="youtube embed">
          <div>iframe content</div>
        </iframe>
      </QuillEditedContent>
    );

    expect(screen.getByRole('link')).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('button')).toHaveAttribute('tabindex', '0');
    expect(screen.getByTitle('youtube embed')).toHaveAttribute('tabindex', '0');
  });

  describe('videos embedded through the rich text editor', () => {
    // The width the browser would use for the iframe: an inline style or a
    // width attribute set on the element itself, otherwise whatever the
    // stylesheets (including the styled-components rules) resolve to.
    const getEffectiveWidth = (iframe: HTMLElement): string => {
      const inlineWidth = iframe.style.width;
      if (inlineWidth) return inlineWidth;

      const widthAttribute = iframe.getAttribute('width');
      if (widthAttribute) return widthAttribute;

      return window.getComputedStyle(iframe).width;
    };

    it('fills the content width instead of keeping a fixed size', () => {
      configureQuill();

      // Insert a video the way the toolbar's video button does, so the iframe
      // is produced by the editor's own video blot.
      const editorElement = document.createElement('div');
      document.body.appendChild(editorElement);
      const quill = new Quill(editorElement, { formats: ['video'] });
      quill.insertEmbed(
        0,
        'video',
        'https://www.youtube.com/embed/dQw4w9WgXcQ',
        'user'
      );
      const editorIframe = quill.root.querySelector('iframe');
      if (!editorIframe) throw new Error('The editor did not create an iframe');
      const savedIframeHtml = editorIframe.outerHTML;
      document.body.removeChild(editorElement);

      // Show it to a participant, e.g. in a survey page description.
      render(
        <QuillEditedContent>
          <div dangerouslySetInnerHTML={{ __html: savedIframeHtml }} />
        </QuillEditedContent>
      );

      const iframe = screen.getByTitle('Embedded video');

      expect(getEffectiveWidth(iframe)).toBe('100%');
    });
  });

  describe('videos that already have a size', () => {
    it('does not override a width set on the iframe', () => {
      render(
        <QuillEditedContent>
          <iframe title="sized video" width="400" height="300" />
        </QuillEditedContent>
      );

      const iframe = screen.getByTitle('sized video');

      expect(window.getComputedStyle(iframe).width).not.toBe('100%');
      expect(window.getComputedStyle(iframe).aspectRatio).not.toBe('16 / 9');
    });

    it.each([
      ['saved form', { 'data-align': 'left' }],
      ['saved form', { 'data-align': 'right' }],
      ['editor form', { className: 'ql-iframe-align-left' }],
      ['editor form', { className: 'ql-iframe-align-right' }],
    ])(
      'keeps an unsized left or right video narrower than the content (%s)',
      (_form, props) => {
        render(
          <QuillEditedContent>
            <iframe title="aligned video" {...props} />
          </QuillEditedContent>
        );

        const iframe = screen.getByTitle('aligned video');

        expect(window.getComputedStyle(iframe).width).not.toBe('100%');
        expect(window.getComputedStyle(iframe).aspectRatio).toBe('16 / 9');
      }
    );

    it.each([
      ['not aligned', {}],
      ['aligned left', { 'data-align': 'left' }],
      ['aligned right', { 'data-align': 'right' }],
      ['aligned in the editor', { className: 'ql-iframe-align-left' }],
    ])(
      'keeps the 16:9 ratio and the width of a resized video (%s)',
      (_form, props) => {
        render(
          <QuillEditedContent>
            <iframe
              title="resized video"
              width="50%"
              height="auto"
              {...props}
            />
          </QuillEditedContent>
        );

        const iframe = screen.getByTitle('resized video');

        expect(iframe).toHaveAttribute('width', '50%');
        expect(window.getComputedStyle(iframe).aspectRatio).toBe('16 / 9');
        expect(window.getComputedStyle(iframe).height).toBe('auto');
        expect(window.getComputedStyle(iframe).width).not.toBe('100%');
      }
    );

    it('keeps an unsized centered video full width', () => {
      render(
        <QuillEditedContent>
          <iframe title="centered video" data-align="center" />
        </QuillEditedContent>
      );

      expect(
        window.getComputedStyle(screen.getByTitle('centered video')).width
      ).toBe('100%');
    });

    it('gives an iframe without a size a 16:9 ratio', () => {
      render(
        <QuillEditedContent>
          <iframe title="unsized video" />
        </QuillEditedContent>
      );

      const iframe = screen.getByTitle('unsized video');

      expect(window.getComputedStyle(iframe).aspectRatio).toBe('16 / 9');
    });
  });
});
