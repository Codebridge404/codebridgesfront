import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PosCashMovementModal } from '@/components/pos/shifts/PosCashMovementModal';
import { PosShiftOpenModal } from '@/components/pos/shifts/PosShiftOpenModal';

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
}));

describe('Register shift forms', () => {
  it('submits the preset starting cash and note and closes after confirmation', async () => {
    const onClose = vi.fn();
    const onConfirmOpen = vi.fn().mockResolvedValue(undefined);
    render(<PosShiftOpenModal isOpen onClose={onClose} onConfirmOpen={onConfirmOpen} />);
    fireEvent.click(screen.getByRole('button', { name: '$150' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Morning' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Open Shift' }));
    expect(onConfirmOpen).toHaveBeenCalledExactlyOnceWith(150, 'Morning');
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it.each(['0', '-1', '1.001'])('rejects an invalid cash amount of %s', (amount) => {
    const record = vi.fn();
    render(<PosCashMovementModal isOpen onClose={vi.fn()} onRecordMovement={record} />);
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: amount } });
    expect(screen.getByRole('spinbutton')).toBeInvalid();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Movement' }));
    expect(record).not.toHaveBeenCalled();
  });

  it('keeps a rejected withdrawal available for correction without posting twice', async () => {
    const alert = vi.fn();
    vi.stubGlobal('alert', alert);
    const record = vi.fn().mockRejectedValue(new Error('Drawer closed'));
    const close = vi.fn();
    render(<PosCashMovementModal isOpen onClose={close} onRecordMovement={record} />);
    fireEvent.click(screen.getByRole('button', { name: /Cash Out/ }));
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '12.25' } });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: ' Supplies ' } });
    const submit = screen.getByRole('button', { name: 'Confirm Movement' });
    fireEvent.click(submit);
    expect(submit).toBeDisabled();
    fireEvent.click(submit);
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Drawer closed'));
    expect(record).toHaveBeenCalledExactlyOnceWith('out', 12.25, 'Supplies');
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByRole('spinbutton')).toHaveValue(12.25);
    expect(submit).toBeEnabled();
  });
});
