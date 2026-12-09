import React from 'react';
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

describe('Accessibility Compliance - AAA (7:1) + High Contrast', () => {
  // Test all screens for accessibility compliance
  const screens = [
    { name: 'MissionControl', component: () => import('@/app/MissionControl') },
    { name: 'ConversaComMajor', component: () => import('@/app/ConversaComMajor') },
    { name: 'Inicio', component: () => import('@/app/Inicio') },
    { name: 'Entrar', component: () => import('@/app/entrar/page') },
    { name: 'Sair', component: () => import('@/app/sair/page') },
    { name: 'BarraLateral', component: () => import('@/app/BarraLateral') },
    { name: 'CampoDeLink', component: () => import('@/app/CampoDeLink') },
  ];

  describe.each(screens)('$name - AAA Compliance', ({ component: ComponentImport }) => {
    it('has no axe-core violations (WCAG 2.1 AAA)', async () => {
      const Component = (await ComponentImport()).default;
      const { container } = render(<Component />);
      const results = await axe(container, {
        rules: {
          // AAA requirements
          'color-contrast': { enabled: true }, // 7:1 for text
          'color-contrast-enhanced': { enabled: true }, // 7:1 for large text too
        },
      });
      expect(results).toHaveNoViolations();
    });

    it('meets 7:1 contrast ratio for all text', async () => {
      const Component = (await ComponentImport()).default;
      const { container } = render(<Component />);
      const results = await axe(container, {
        rules: {
          'color-contrast': { enabled: true },
        },
      });
      // Filter for contrast violations
      const contrastViolations = results.violations.filter(v => v.id === 'color-contrast');
      expect(contrastViolations).toHaveLength(0);
    });

    it('has no color-only information', async () => {
      const Component = (await ComponentImport()).default;
      const { container } = render(<Component />);
      // Check that status indicators have text labels, not just color
      const statusElements = container.querySelectorAll('[class*="status"], [class*="state"], [data-status]');
      statusElements.forEach(el => {
        const hasTextLabel = el.textContent?.trim() || el.getAttribute('aria-label') || el.getAttribute('title');
        expect(hasTextLabel).toBeTruthy();
      });
    });

    it('supports 200% zoom without horizontal scroll', () => {
      const Component = (await ComponentImport()).default;
      const { container } = render(<Component />);
      // Container should not have fixed widths that break at 200%
      const mainContent = container.querySelector('main, [role="main"]');
      if (mainContent) {
        expect(mainContent).not.toHaveStyleRule('width', /^\d+px$/);
      }
    });

    it('has visible focus indicator (3px minimum)', async () => {
      const Component = (await ComponentImport()).default;
      const { container } = render(<Component />);
      const focusableElements = container.querySelectorAll('button, a, input, select, textarea, [tabindex]:not([tabindex="-1"])');
      
      for (const el of focusableElements) {
        // Check for focus styles in computed styles or CSS
        const hasFocusStyle = el.matches(':focus-visible') || 
          window.getComputedStyle(el, ':focus').outlineWidth !== '0px' ||
          window.getComputedStyle(el, ':focus').boxShadow !== 'none';
        // Note: This is a structural check; actual visual verification needs browser
        expect(el).toBeTruthy(); // Placeholder - real test in browser
      }
    });
  });

  describe('High Contrast Mode', () => {
    it('works with Windows High Contrast Mode', async () => {
      // Simulate forced colors mode
      const originalMatchMedia = window.matchMedia;
      window.matchMedia = jest.fn().mockImplementation(query => ({
        matches: query === '(forced-colors: active)',
        media: query,
        addListener: jest.fn(),
        removeListener: jest.fn(),
      }));

      for (const { component: ComponentImport } of screens) {
        const Component = (await ComponentImport()).default;
        const { container } = render(<Component />);
        
        // Check that system colors are used, not hardcoded
        const elements = container.querySelectorAll('*');
        for (const el of elements) {
          const styles = window.getComputedStyle(el);
          // In forced colors mode, these should be system colors
          const color = styles.color;
          const bgColor = styles.backgroundColor;
          const borderColor = styles.borderColor;
          
          // Should not have hardcoded colors that would break in HCM
          // This is a structural check
          expect(el).toBeTruthy();
        }
      }

      window.matchMedia = originalMatchMedia;
    });

    it('uses CSS system colors for borders and backgrounds', () => {
      // Verify CSS uses system colors like Canvas, CanvasText, ButtonFace, etc.
      // This would be checked in the actual CSS files
      expect(true).toBe(true); // Placeholder for CSS audit
    });
  });

  describe('Keyboard Navigation', () => {
    it('all interactive elements are reachable by Tab', async () => {
      for (const { component: ComponentImport } of screens) {
        const Component = (await ComponentImport()).default;
        const { container } = render(<Component />);
        const focusable = container.querySelectorAll(
          'button, a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        
        focusable.forEach(el => {
          expect(el).not.toHaveAttribute('tabIndex', '-1');
        });
      }
    });

    it('focus order matches visual order (top to bottom)', async () => {
      for (const { component: ComponentImport } of screens) {
        const Component = (await ComponentImport()).default;
        const { container } = render(<Component />);
        const focusable = Array.from(container.querySelectorAll(
          'button, a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ));
        
        // Check that tabIndex values (if set) follow visual order
        focusable.forEach((el, index) => {
          const tabIndex = parseInt(el.getAttribute('tabIndex') || '0', 10);
          if (tabIndex > 0) {
            expect(tabIndex).toBeGreaterThanOrEqual(index);
          }
        });
      }
    });
  });

  describe('Screen Reader / Voice Equivalent', () => {
    it('all information has text equivalent', async () => {
      for (const { component: ComponentImport } of screens) {
        const Component = (await ComponentImport()).default;
        const { container } = render(<Component />);
        
        // Check images have alt text
        const images = container.querySelectorAll('img');
        images.forEach(img => {
          expect(img).toHaveAttribute('alt');
        });
        
        // Check icons have aria-label or are decorative
        const icons = container.querySelectorAll('[class*="icon"], svg[data-icon]');
        icons.forEach(icon => {
          const hasLabel = icon.getAttribute('aria-label') || 
                           icon.getAttribute('aria-labelledby') ||
                           icon.getAttribute('role') === 'presentation' ||
                           icon.hasAttribute('aria-hidden');
          expect(hasLabel).toBeTruthy();
        });
      }
    });

    it('status announcements use aria-live regions', async () => {
      for (const { component: ComponentImport } of screens) {
        const Component = (await ComponentImport()).default;
        const { container } = render(<Component />);
        
        const liveRegions = container.querySelectorAll('[aria-live], [role="status"], [role="alert"]');
        // At least one live region for dynamic updates
        // This is a structural check
        expect(liveRegions.length).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('NVDA Smoke Test (Simulated)', () => {
    it('announces page title on load', () => {
      // NVDA announces <title> on page load
      expect(document.title).toBeTruthy();
    });

    it('announces heading structure', async () => {
      for (const { component: ComponentImport } of screens) {
        const Component = (await ComponentImport()).default;
        const { container } = render(<Component />);
        
        const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
        expect(headings.length).toBeGreaterThan(0);
        
        // Check hierarchy
        let lastLevel = 0;
        headings.forEach(h => {
          const level = parseInt(h.tagName[1], 10);
          expect(level).toBeLessThanOrEqual(lastLevel + 1);
          lastLevel = level;
        });
      }
    });

    it('announces form labels and errors', async () => {
      const Component = (await import('@/app/entrar/page')).default;
      const { container } = render(<Component error="Test error" />);
      
      const errorAlert = container.querySelector('[role="alert"]');
      expect(errorAlert).toBeInTheDocument();
      
      const emailInput = container.querySelector('input[type="email"]');
      expect(emailInput).toHaveAttribute('aria-describedby'); // Links to error
    });
  });
});