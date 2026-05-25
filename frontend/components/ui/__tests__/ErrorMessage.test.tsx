import { render, screen } from '@testing-library/react';
import { ErrorMessage } from '../ErrorMessage';

describe('ErrorMessage', () => {
  it('renderiza a mensagem de erro', () => {
    render(<ErrorMessage error={{ message: 'Algo deu errado' }} />);
    expect(screen.getByText('Algo deu errado')).toBeInTheDocument();
  });

  it('renderiza SystemOffline quando error.message contém "Network error"', () => {
    render(<ErrorMessage error={{ message: 'Network error: servidor inacessível' }} onRetry={vi.fn()} />);
    expect(screen.getByText(/Sinal perdido/i)).toBeInTheDocument();
  });
});
