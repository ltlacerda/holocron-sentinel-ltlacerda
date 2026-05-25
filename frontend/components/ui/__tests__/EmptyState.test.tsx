import { render, screen } from '@testing-library/react';
import { EmptyState } from '../EmptyState';

describe('EmptyState', () => {
  it('renderiza a mensagem passada', () => {
    render(<EmptyState message="Nenhuma entidade encontrada." />);
    expect(screen.getByText('Nenhuma entidade encontrada.')).toBeInTheDocument();
  });
});
