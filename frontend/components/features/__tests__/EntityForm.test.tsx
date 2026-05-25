import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EntityForm } from '../EntityForm';
import { useEntityForm } from '../../../hooks/useEntityForm';

vi.mock('../../../hooks/useEntityForm');
const mockUseEntityForm = vi.mocked(useEntityForm);

const defaultHook = (overrides = {}) => ({
  fields: { name: '' },
  setField: vi.fn(),
  submit: vi.fn(),
  status: 'idle' as const,
  error: null,
  reset: vi.fn(),
  ...overrides,
});

describe('EntityForm', () => {
  it('renderiza o campo de nome', () => {
    mockUseEntityForm.mockReturnValue(defaultHook());
    render(<EntityForm onCreated={vi.fn()} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('exibe mensagem de sucesso quando status=success', () => {
    mockUseEntityForm.mockReturnValue(defaultHook({ status: 'success' }));
    render(<EntityForm onCreated={vi.fn()} />);
    expect(screen.getByText(/Entidade criada com sucesso/i)).toBeInTheDocument();
  });

  it('exibe mensagem de erro quando status=error', () => {
    mockUseEntityForm.mockReturnValue(defaultHook({
      status: 'error',
      error: { message: 'Erro interno do servidor' },
    }));
    render(<EntityForm onCreated={vi.fn()} />);
    expect(screen.getByText('Erro interno do servidor')).toBeInTheDocument();
  });

  it('chama setField ao digitar no input', async () => {
    const setField = vi.fn();
    mockUseEntityForm.mockReturnValue(defaultHook({ setField }));
    render(<EntityForm onCreated={vi.fn()} />);
    await userEvent.type(screen.getByRole('textbox'), 'A');
    expect(setField).toHaveBeenCalledWith('name', expect.any(String));
  });
});
