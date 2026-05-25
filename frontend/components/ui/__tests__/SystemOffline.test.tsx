import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SystemOffline } from '../SystemOffline';

describe('SystemOffline', () => {
  it('modo compact renderiza "Sinal perdido"', () => {
    render(<SystemOffline compact />);
    expect(screen.getByText(/Sinal perdido/i)).toBeInTheDocument();
  });

  it('modo full renderiza mensagem de servidor inacessível', () => {
    render(<SystemOffline />);
    expect(screen.getByText(/inacessível/i)).toBeInTheDocument();
  });

  it('botão Tentar chama onRetry quando fornecido', async () => {
    const onRetry = vi.fn();
    render(<SystemOffline compact onRetry={onRetry} />);
    await userEvent.click(screen.getByText('Tentar'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
