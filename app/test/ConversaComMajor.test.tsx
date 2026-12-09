import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import ConversaComMajor from '@/app/ConversaComMajor';

expect.extend(toHaveNoViolations);

describe('ConversaComMajor - Chat com a Major', () => {
  const renderChat = (props = {}) => {
    return render(<ConversaComMajor {...props} />);
  };

  describe('Rendering', () => {
    it('renders without crashing', () => {
      renderChat();
      expect(screen.getByRole('log', { name: /conversa|chat/i })).toBeInTheDocument();
    });

    it('displays message history', () => {
      renderChat({ messages: [{ role: 'user', content: 'Olá' }, { role: 'assistant', content: 'Oi, Senhor!' }] });
      expect(screen.getByText('Olá')).toBeInTheDocument();
      expect(screen.getByText('Oi, Senhor!')).toBeInTheDocument();
    });

    it('shows microphone button', () => {
      renderChat();
      expect(screen.getByRole('button', { name: /microfone|mic/i })).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe violations', async () => {
      const { container } = renderChat();
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('messages have proper roles', () => {
      renderChat({ messages: [{ role: 'user', content: 'Test' }] });
      expect(screen.getByRole('listitem', { name: /Test/i })).toBeInTheDocument();
    });

    it('live region for new messages', () => {
      renderChat();
      expect(screen.getByRole('status', { name: /nova mensagem|new message/i })).toBeInTheDocument();
    });
  });

  describe('Voice Interaction', () => {
    it('starts listening on mic button press', async () => {
      const user = userEvent.setup();
      renderChat({ onMicPress: jest.fn() });
      
      const micButton = screen.getByRole('button', { name: /microfone|mic/i });
      await user.click(micButton);
      
      expect(micButton).toHaveAttribute('aria-pressed', 'true');
    });

    it('stops listening on mic button release', async () => {
      const user = userEvent.setup();
      renderChat({ onMicRelease: jest.fn() });
      
      const micButton = screen.getByRole('button', { name: /microfone|mic/i });
      await user.click(micButton);
      await user.click(micButton);
      
      expect(micButton).toHaveAttribute('aria-pressed', 'false');
    });

    it('shows listening indicator', () => {
      renderChat({ isListening: true });
      expect(screen.getByText(/ouvindo|listening/i)).toBeInTheDocument();
    });
  });

  describe('Barge-in (Falar por cima)', () => {
    it('stops Major\'s speech when user speaks', () => {
      renderChat({ isSpeaking: true, onBargeIn: jest.fn() });
      const stopButton = screen.getByRole('button', { name: /parar|stop/i });
      fireEvent.click(stopButton);
      // onBargeIn should be called
    });
  });
});