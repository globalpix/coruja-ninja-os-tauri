import React from 'react';
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import Inicio from '@/app/Inicio';

expect.extend(toHaveNoViolations);

describe('Inicio - Tela Inicial', () => {
  const renderInicio = (props = {}) => {
    return render(<Inicio {...props} />);
  };

  describe('Rendering', () => {
    it('renders without crashing', () => {
      renderInicio();
      expect(screen.getByRole('main')).toBeInTheDocument();
    });

    it('shows welcome message', () => {
      renderInicio();
      expect(screen.getByText(/bem[- ]?vindo|welcome|olá|senhor/i)).toBeInTheDocument();
    });

    it('displays system status summary', () => {
      renderInicio({ systems: { brain: true, voice: true, model: true } });
      expect(screen.getByText(/sistemas|systems|online/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe violations', async () => {
      const { container } = renderInicio();
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('has single H1', () => {
      renderInicio();
      const headings = screen.getAllByRole('heading', { level: 1 });
      expect(headings).toHaveLength(1);
    });

    it('focus order is logical', () => {
      renderInicio();
      const focusable = screen.getAllByRole('button');
      focusable.forEach((el, i) => {
        expect(el).toHaveAttribute('tabIndex', String(i));
      });
    });
  });
});