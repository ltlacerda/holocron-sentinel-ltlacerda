import { render, screen } from '@testing-library/react';
import { AlertBadge } from '../AlertBadge';

describe('AlertBadge', () => {
  it('não renderiza nada quando ratio < 0.8', () => {
    const { container } = render(<AlertBadge count={7} limit={10} />);
    expect(container.firstChild).toBeNull();
  });

  it('renderiza badge com 80% quando ratio = 0.8', () => {
    render(<AlertBadge count={8} limit={10} />);
    expect(screen.getByText(/80%/)).toBeInTheDocument();
  });

  it('renderiza badge com 100% quando ratio = 1.0 (suspenso)', () => {
    render(<AlertBadge count={10} limit={10} />);
    expect(screen.getByText(/100%/)).toBeInTheDocument();
  });

  it('não renderiza nada quando count = 0', () => {
    const { container } = render(<AlertBadge count={0} limit={10} />);
    expect(container.firstChild).toBeNull();
  });
});
