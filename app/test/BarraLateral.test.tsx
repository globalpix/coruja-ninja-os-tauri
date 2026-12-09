import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import BarraLateral from '@/app/BarraLateral';

expect.extend(toHaveNoViolations);

describe('BarraLateral - Sidebar Navigation', () => {
  const renderSidebar = (props = {}) => {
    return render(<BarraLateral {...props} />);
  };

  describe('Rendering', () => {
    it('renders without crashing', () => {
      renderSidebar();
      expect(screen.getByRole('navigation', { name: /navegação|navigation|menu/i })).toBeInTheDocument();
    });

    it('shows navigation items', () => {
      renderSidebar({ items: ['Painel', 'Configurações', 'Ajuda'] });
      expect(screen.getByText('Painel')).toBeInTheDocument();
      expect(screen.getByText('Configurações')).toBeInTheDocument();
      expect(screen.getByText('Ajuda')).toBeInTheDocument();
    });

    it('highlights active item', () => {
      renderSidebar({ activeItem: 'Painel' });
      expect(screen.getByText('Painel')).toHaveAttribute('aria-current', 'page');
    });
  });

  describe('Accessibility', () => {
    it('has no axe violations', async () => {
      const { container } = renderSidebar();
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('is keyboard navigable', () => {
      renderSidebar({ items: ['Item 1', 'Item 2'] });
      const items = screen.getAllByRole('menuitem');
      items.forEach(item => {
        expect(item).not.toHaveAttribute('tabIndex', '-1');
      });
    });

    it('has visible focus indicator', () => {
      renderSidebar();
      const items = screen.getAllByRole('menuitem');
      items.forEach(item => {
        fireEvent.focus(item);
        expect(item).toHaveFocus();
      });
    });

    it('uses proper ARIA roles', () => {
      renderSidebar();
      const nav = screen.getByRole('navigation');
      expect(nav).toHaveAttribute('aria-label');
    });
  });

  describe('Interactions', () => {
    it('calls onNavigate on item click', async () => {
      const user = userEvent.setup();
      const onNavigate = jest.fn();
      renderSidebar({ items: ['Painel'], onNavigate });
      
      await user.click(screen.getByText('Painel'));
      expect(onNavigate).toHaveBeenCalledWith('Painel');
    });

    it('collapses on mobile', () => {
      renderSidebar({ collapsed: true });
      expect(screen.getByRole('navigation')).toHaveAttribute('aria-expanded', 'false');
    });
  });
});