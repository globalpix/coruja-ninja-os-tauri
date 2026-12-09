import React from 'react';
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import Sair from '@/app/sair/page';

expect.extend(toHaveNoViolations);

describe('Sair - Logout Screen', () => {
  const renderSair = (props = {}) => {
    return render(<Sair {...props} />);
  };

  describe('Rendering', () => {
    it('renders without crashing', () => {
      renderSair();
      expect(screen.getByRole('main')).toBeInTheDocument();
    });

    it('shows logout confirmation', () => {
      renderSair();
      expect(screen.getByText(/sair|logout|desconectar/i)).toBeInTheDocument();
    });

    it('shows user info', () => {
      renderSair({ user: { email: 'test@example.com', name: 'Fabricio' } });
      expect(screen.getByText('test@example.com')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe violations', async () => {
      const { container } = renderSair();
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('confirm button is prominent', () => {
      renderSair();
      const confirmBtn = screen.getByRole('button', { name: /confirmar|sim|sair/i });
      expect(confirmBtn).toBeInTheDocument();
    });

    it('cancel button is accessible', () => {
      renderSair();
      const cancelBtn = screen.getByRole('button', { name: /cancelar|não|voltar/i });
      expect(cancelBtn).toBeInTheDocument();
    });
  });

  describe('Functionality', () => {
    it('calls onConfirm on confirm', () => {
      const onConfirm = jest.fn();
      renderSair({ onConfirm });
      fireEvent.click(screen.getByRole('button', { name: /confirmar|sim|sair/i }));
      expect(onConfirm).toHaveBeenCalled();
    });

    it('calls onCancel on cancel', () => {
      const onCancel = jest.fn();
      renderSair({ onCancel });
      fireEvent.click(screen.getByRole('button', { name: /cancelar|não|voltar/i }));
      expect(onCancel).toHaveBeenCalled();
    });
  });
});