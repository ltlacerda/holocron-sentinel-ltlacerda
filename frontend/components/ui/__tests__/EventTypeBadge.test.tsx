import { render, screen } from '@testing-library/react';
import { EventTypeBadge } from '../EventTypeBadge';

describe('EventTypeBadge', () => {
  it('renderiza INFO para tipo info', () => {
    render(<EventTypeBadge type="info" />);
    expect(screen.getByText('INFO')).toBeInTheDocument();
  });

  it('renderiza ALERTA para tipo warning', () => {
    render(<EventTypeBadge type="warning" />);
    expect(screen.getByText('ALERTA')).toBeInTheDocument();
  });

  it('renderiza CRÍTICO para tipo critical', () => {
    render(<EventTypeBadge type="critical" />);
    expect(screen.getByText('CRÍTICO')).toBeInTheDocument();
  });
});
