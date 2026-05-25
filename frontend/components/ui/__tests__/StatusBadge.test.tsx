import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../StatusBadge';

describe('StatusBadge', () => {
  it('renderiza "Ativo" para status active', () => {
    render(<StatusBadge status="active" />);
    expect(screen.getByText('Ativo')).toBeInTheDocument();
  });

  it('renderiza "Suspenso" para status suspended', () => {
    render(<StatusBadge status="suspended" />);
    expect(screen.getByText('Suspenso')).toBeInTheDocument();
  });
});
