import { StrictMode } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useRegisterSW } from 'virtual:pwa-register/react';
import App from '@/src/App';
import { clearAllMatchHistory, getAllMatchRecords } from '@/src/storage/indexedDb';

describe('TP TACTICS Single-Page Game Integration Flows', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await clearAllMatchHistory();
    window.location.hash = '#/';
  });

  it('renders the immediate single-page game at / without a landing page or visible A1-C3 labels', async () => {
    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('JOGO DA VELHA!');
    });

    expect(screen.getByText('O clássico que nunca fica velho.')).toBeInTheDocument();
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByText(/Dois jogadores/i)).not.toBeInTheDocument();

    const scoreboard = screen.getByRole('region', { name: /Placar da partida/i });
    expect(within(scoreboard).getByText('Você')).toBeInTheDocument();
    expect(within(scoreboard).getByText('Máquina')).toBeInTheDocument();

    // All 5 difficulties visible
    for (const label of ['Iniciante', 'Fácil', 'Intermediário', 'Difícil', 'Imbatível']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }

    // No visible A1..C3 coordinates inside grid cells
    const grid = screen.getByRole('grid');
    expect(within(grid).queryByText('A1')).not.toBeInTheDocument();
    expect(within(grid).queryByText('B2')).not.toBeInTheDocument();

    // Quiet signature footer without TP TACTICS branding or MIT
    expect(screen.queryByText(/TP TACTICS/i)).not.toBeInTheDocument();
    expect(screen.getByText(/^© 2026 Thiago Pereira$/)).toBeInTheDocument();
    expect(screen.queryByText(/MIT/i)).not.toBeInTheDocument();
  });

  it('supports keyboard arrow navigation and move placement on the 3x3 board', async () => {
    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    const cell11 = await screen.findByRole('gridcell', {
      name: /Linha 1, coluna 1, vazia/i,
    });
    cell11.focus();
    fireEvent.keyDown(cell11, { key: 'ArrowRight' });

    const cell12 = screen.getByRole('gridcell', {
      name: /Linha 1, coluna 2, vazia/i,
    });
    expect(document.activeElement).toBe(cell12);

    fireEvent.click(cell12);
    await waitFor(() => {
      expect(
        screen.getByRole('gridcell', { name: /Linha 1, coluna 2, X/i })
      ).toBeInTheDocument();
    });
  });

  it('plays Human vs AI mode to completion, updates scoreboard once under StrictMode, and resets score cleanly', async () => {
    window.localStorage.setItem(
      'tp_tactics_prefs_v1',
      JSON.stringify({ aiVisualDelayMs: 0, defaultDifficulty: 'beginner' })
    );
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    await screen.findByRole('heading', { level: 1 });

    // Play turns against the machine until the match finishes
    for (let turn = 0; turn < 5; turn++) {
      const status = screen.getByRole('status');
      if (/Bora de novo\?/i.test(status.textContent ?? '')) {
        break;
      }
      const emptyCells = screen.queryAllByRole('gridcell', { name: /, vazia$/i });
      if (emptyCells.length === 0) {
        break;
      }
      fireEvent.click(emptyCells[0]);

      await waitFor(() => {
        const currentStatus = screen.getByRole('status').textContent ?? '';
        expect(currentStatus).toMatch(/Sua vez!|Bora de novo\?/i);
      });
    }

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/Bora de novo\?/i);
    });

    await waitFor(async () => {
      const saved = await getAllMatchRecords();
      expect(saved).toHaveLength(1);
      expect(saved[0].mode).toBe('human-vs-ai');
    });

    const scoreboard = screen.getByRole('region', { name: /Placar da partida/i });
    expect(within(scoreboard).getAllByText('1')).toHaveLength(1);
    expect(within(scoreboard).getAllByText('0')).toHaveLength(2);

    // Reset score clears back to 0-0-0
    fireEvent.click(screen.getByRole('button', { name: /Zerar placar/i }));
    await waitFor(() => {
      expect(within(scoreboard).getAllByText('0')).toHaveLength(3);
    });

    const setStateWarnings = errorSpy.mock.calls.filter((args) =>
      String(args[0]).includes('Cannot update a component')
    );
    expect(setStateWarnings).toHaveLength(0);
    errorSpy.mockRestore();
  });

  it('cancels pending AI moves when switching difficulty, allows choosing O, and lets AI start first', async () => {
    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    // Human plays X at 1,1
    fireEvent.click(
      await screen.findByRole('gridcell', { name: /Linha 1, coluna 1, vazia/i })
    );

    // Switch difficulty while AI timer is pending -> board resets cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Difícil' }));
    await waitFor(() => {
      expect(
        screen.getByRole('gridcell', { name: /Linha 1, coluna 1, vazia/i })
      ).toBeInTheDocument();
    });

    // Switch player symbol to O and starter to Machine -> Machine plays X first
    fireEvent.click(screen.getByRole('button', { name: 'O' }));
    fireEvent.click(screen.getByRole('button', { name: 'Máquina' }));

    await waitFor(
      () => {
        const xCells = screen.queryAllByRole('gridcell', { name: /, X$/i });
        expect(xCells).toHaveLength(1);
      },
      { timeout: 2000 }
    );
  });

  it('ignores saved non-pt-BR language preferences, removes language selectors, and supports sound toggle, Settings modal, and How to Play modal', async () => {
    window.localStorage.setItem('tp_tactics_prefs_v1', JSON.stringify({ language: 'en' }));

    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('JOGO DA VELHA!');
    });
    expect(document.documentElement.lang).toBe('pt-BR');

    // No language selection controls in header
    expect(screen.queryByRole('group', { name: 'Idioma' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Português (Brasil)' })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'English' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Español' })).not.toBeInTheDocument();

    // Sound mute/unmute
    const muteBtn = screen.getByRole('button', { name: 'Silenciar sons' });
    fireEvent.click(muteBtn);
    expect(screen.getByRole('button', { name: 'Ativar sons' })).toBeInTheDocument();

    // Open Settings modal — no language selector inside, player name works
    fireEvent.click(screen.getByRole('button', { name: 'Configurações' }));
    expect(screen.queryByLabelText('Idioma')).not.toBeInTheDocument();
    const nameInput = await screen.findByLabelText('Seu nome');
    fireEvent.change(nameInput, { target: { value: 'Thiago' } });
    fireEvent.click(screen.getByRole('button', { name: 'Pronto!' }));

    const scoreboard = screen.getByRole('region', { name: /Placar da partida/i });
    expect(within(scoreboard).getByText('Thiago')).toBeInTheDocument();

    // Open How to Play modal
    fireEvent.click(screen.getByRole('button', { name: 'Como jogar' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Como jogar');
    expect(screen.getByText('Exemplos rápidos')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Entendi, bora jogar!/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('never renders the PWA update notification even when needRefresh is true and keeps pt-BR footer consistent', async () => {
    const mockedUseRegisterSW = vi.mocked(useRegisterSW);
    mockedUseRegisterSW.mockReturnValue({
      needRefresh: [true, vi.fn()],
      offlineReady: [false, vi.fn()],
      updateServiceWorker: vi.fn(),
    });

    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('JOGO DA VELHA!');
    });

    expect(mockedUseRegisterSW).toHaveBeenCalled();
    expect(screen.queryByText('Nova versão pronta!')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Atualizar' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Dois jogadores/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Idioma' })).not.toBeInTheDocument();
    expect(screen.getByText(/^© 2026 Thiago Pereira$/)).toBeInTheDocument();
  });
});
