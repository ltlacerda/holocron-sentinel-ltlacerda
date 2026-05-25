import { render, screen } from '@testing-library/react';
import { NavLink } from '../NavLink';

vi.mock('next/link', () => ({
  default: ({
    href,
    className,
    children,
  }: {
    href: string;
    className?: string;
    children: React.ReactNode;
  }) => <a href={href} className={className}>{children}</a>,
}));

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

import { usePathname } from 'next/navigation';
const mockUsePathname = vi.mocked(usePathname);

describe('NavLink', () => {
  it('renderiza o label corretamente', () => {
    mockUsePathname.mockReturnValue('/');
    render(<NavLink href="/dashboard" label="Monitoramento" />);
    expect(screen.getByText('Monitoramento')).toBeInTheDocument();
  });

  it('adiciona classe "current" quando pathname corresponde ao href', () => {
    mockUsePathname.mockReturnValue('/dashboard');
    render(<NavLink href="/dashboard" label="Monitoramento" />);
    expect(screen.getByText('Monitoramento').closest('a')).toHaveClass('current');
  });

  it('não adiciona classe "current" quando pathname não corresponde', () => {
    mockUsePathname.mockReturnValue('/ranking');
    render(<NavLink href="/dashboard" label="Monitoramento" />);
    expect(screen.getByText('Monitoramento').closest('a')).not.toHaveClass('current');
  });

  it('adiciona classe "current" para sub-rotas do href', () => {
    mockUsePathname.mockReturnValue('/dashboard/detail');
    render(<NavLink href="/dashboard" label="Monitoramento" />);
    expect(screen.getByText('Monitoramento').closest('a')).toHaveClass('current');
  });
});
