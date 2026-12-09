import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import CampoDeLink from '@/app/CampoDeLink';

expect.extend(toHaveNoViolations);

describe('CampoDeLink - URL Input Field', () => {
  const renderField = (props = {}) => {
    return render(<CampoDeLink {...props} />);
  };

  describe('Rendering', () => {
    it('renders without crashing', () => {
      renderField();
      expect(screen.getByRole('textbox', { name: /url|link/i })).toBeInTheDocument();
    });

    it('shows submit button', () => {
      renderField();
      expect(screen.getByRole('button', { name: /enviar|submit|abrir/i })).toBeInTheDocument();
    });

    it('shows placeholder text', () => {
      renderField({ placeholder: 'Cole a URL aqui...' });
      expect(screen.getByPlaceholderText(/cole|url|link/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe violations', async () => {
      const { container } = renderField();
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('input has proper label', () => {
      renderField({ label: 'URL do conteúdo' });
      expect(screen.getByLabelText(/url do conteúdo/i)).toBeInTheDocument();
    });

    it('submit button is accessible', () => {
      renderField();
      const submitBtn = screen.getByRole('button', { name: /enviar|submit/i });
      expect(submitBtn).not.toBeDisabled();
    });

    it('shows validation errors with aria-live', () => {
      renderField({ error: 'URL inválida' });
      expect(screen.getByRole('alert')).toHaveTextContent(/inválida|invalid/i);
    });
  });

  describe('Validation', () => {
    it('accepts valid URLs', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();
      renderField({ onSubmit });
      
      await user.type(screen.getByRole('textbox'), 'https://example.com');
      await user.click(screen.getByRole('button', { name: /enviar|submit/i }));
      
      expect(onSubmit).toHaveBeenCalledWith('https://example.com');
    });

    it('rejects invalid URLs', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();
      renderField({ onSubmit });
      
      await user.type(screen.getByRole('textbox'), 'not-a-url');
      await user.click(screen.getByRole('button', { name: /enviar|submit/i }));
      
      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('accepts text input (not just URLs)', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();
      renderField({ acceptText: true, onSubmit });
      
      await user.type(screen.getByRole('textbox'), 'Texto livre para a Major');
      await user.click(screen.getByRole('button', { name: /enviar|submit/i }));
      
      expect(onSubmit).toHaveBeenCalledWith('Texto livre para a Major');
    });
  });

  describe('Interactions', () => {
    it('submits on Enter key', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();
      renderField({ onSubmit });
      
      await user.type(screen.getByRole('textbox'), 'https://example.com{Enter}');
      
      expect(onSubmit).toHaveBeenCalledWith('https://example.com');
    });

    it('clears input after successful submit', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      renderField({ onSubmit, clearOnSubmit: true });
      
      await user.type(screen.getByRole('textbox'), 'https://example.com');
      await user.click(screen.getByRole('button', { name: /enviar|submit/i }));
      
      expect(screen.getByRole('textbox')).toHaveValue('');
    });
  });
});