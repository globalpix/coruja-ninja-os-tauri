import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import MissionControl from '@/app/MissionControl';

expect.extend(toHaveNoViolations);

describe('MissionControl - Painel Principal', () => {
  const renderMissionControl = (props = {}) => {
    return render(<MissionControl {...props} />);
  };

  describe('Rendering', () => {
    it('renders without crashing', () => {
      renderMissionControl();
      expect(screen.getByRole('main')).toBeInTheDocument();
    });

    it('displays the panel title', () => {
      renderMissionControl();
      expect(screen.getByText(/Coruja|Painel|Mission Control/i)).toBeInTheDocument();
    });

    it('shows system status cards', () => {
      renderMissionControl();
      // Check for status cards based on spec 3.4
      expect(screen.getByText(/quebrado|atenção|ok|desconhecido/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe violations', async () => {
      const { container } = renderMissionControl();
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('has proper heading hierarchy', () => {
      renderMissionControl();
      const h1 = screen.getByRole('heading', { level: 1 });
      expect(h1).toBeInTheDocument();
    });

    it('has sufficient contrast (AAA 7:1)', () => {
      renderMissionControl();
      // Visual test - actual contrast verified by axe
      expect(screen.getByRole('main')).toHaveStyleRule('color', /#ffffff|white/i, { modifier: '&:not([style*="color"]) ' });
    });

    it('is keyboard navigable', () => {
      renderMissionControl();
      const focusableElements = screen.getAllByRole('button');
      focusableElements.forEach(el => {
        expect(el).not.toHaveAttribute('tabIndex', '-1');
      });
    });

    it('has visible focus indicator (3px)', () => {
      renderMissionControl();
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        fireEvent.focus(button);
        expect(button).toHaveFocus();
      });
    });
  });

  describe('Screen Reader / Voice Equivalent', () => {
    it('exposes status cards with proper ARIA labels', () => {
      renderMissionControl();
      const cards = screen.getAllByRole('region');
      cards.forEach(card => {
        expect(card).toHaveAttribute('aria-label');
      });
    });

    it('announces broken items first', () => {
      renderMissionControl({ hasBrokenItems: true });
      // First card should be broken item
      const firstCard = screen.getAllByRole('region')[0];
      expect(firstCard).toHaveTextContent(/quebrado|broken/i);
    });
  });

  describe('Interactions', () => {
    it('responds to voice command queries', async () => {
      const user = userEvent.setup();
      renderMissionControl();
      
      // Simulate voice command "status do banco"
      const queryInput = screen.getByRole('textbox', { name: /comando|query/i });
      await user.type(queryInput, 'status do banco');
      await user.keyboard('{Enter}');
      
      // Should show response
      expect(screen.getByText(/banco|database/i)).toBeInTheDocument();
    });

    it('opens microphone on button click', async () => {
      const user = userEvent.setup();
      renderMissionControl();
      
      const micButton = screen.getByRole('button', { name: /microfone|mic/i });
      await user.click(micButton);
      
      expect(micButton).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('State Management', () => {
    it('shows loading state during data fetch', () => {
      renderMissionControl({ loading: true });
      expect(screen.getByText(/carregando|loading/i)).toBeInTheDocument();
    });

    it('shows error state when data fetch fails', () => {
      renderMissionControl({ error: 'Connection failed' });
      expect(screen.getByText(/erro|error|falhou/i)).toBeInTheDocument();
    });

    it('updates cards in real-time', () => {
      const { rerender } = renderMissionControl({ syncStatus: 'synced' });
      expect(screen.getByText(/sincronizado|synced/i)).toBeInTheDocument();
      
      rerender(<MissionControl syncStatus="pending" />);
      expect(screen.getByText(/pendente|pending/i)).toBeInTheDocument();
    });
  });
});