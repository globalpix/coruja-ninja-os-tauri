import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import Entrar from '@/app/entrar/page';

expect.extend(toHaveNoViolations);

describe('Entrar - Login Screen', () => {
  const renderEntrar = (props = {}) => {
    return render(<Entrar {...props} />);
  };

  describe('Rendering', () => {
    it('renders without crashing', () => {
      renderEntrar();
      expect(screen.getByRole('main')).toBeInTheDocument();
    });

    it('shows login form', () => {
      renderEntrar();
      expect(screen.getByRole('form', { name: /login|entrar/i })).toBeInTheDocument();
    });

    it('has email and password fields', () => {
      renderEntrar();
      expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/senha|password/i)).toBeInTheDocument();
    });

    it('shows invite-only message', () => {
      renderEntrar();
      expect(screen.getByText(/convite|invite|apenas/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe violations', async () => {
      const { container } = renderEntrar();
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('form fields have proper labels', () => {
      renderEntrar();
      expect(screen.getByLabelText(/email/i)).toHaveAttribute('type', 'email');
      expect(screen.getByLabelText(/senha|password/i)).toHaveAttribute('type', 'password');
    });

    it('submit button is accessible', () => {
      renderEntrar();
      const submit = screen.getByRole('button', { name: /entrar|login/i });
      expect(submit).not.toBeDisabled();
    });

    it('shows error messages with aria-live', () => {
      renderEntrar({ error: 'Credenciais inválidas' });
      expect(screen.getByRole('alert')).toHaveTextContent(/inválidas|invalid/i);
    });
  });

  describe('Functionality', () => {
    it('submits form on valid input', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();
      renderEntrar({ onSubmit });
      
      await user.type(screen.getByLabelText(/email/i), 'test@example.com');
      await user.type(screen.getByLabelText(/senha|password/i), 'password123');
      await user.click(screen.getByRole('button', { name: /entrar|login/i }));
      
      expect(onSubmit).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
    });

    it('prevents submit on invalid email', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();
      renderEntrar({ onSubmit });
      
      await user.type(screen.getByLabelText(/email/i), 'invalid-email');
      await user.click(screen.getByRole('button', { name: /entrar|login/i }));
      
      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });
});