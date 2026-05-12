import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/toast';
import { ImageUploader } from './image-uploader';
import type { ImageRef } from './state';
import en from '@/lib/i18n/messages/en.json';

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <QueryClientProvider client={queryClient}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
  return { queryClient, wrapper };
}

function renderUploader(
  overrides: Omit<
    Partial<React.ComponentProps<typeof ImageUploader>>,
    'onUploadStart' | 'onUploadOk' | 'onUploadFail' | 'onRemove'
  > = {},
) {
  // Always-mock spies — typed concretely so `.mock` access works
  // without union narrowing.
  const onUploadStart = vi.fn();
  const onUploadOk = vi.fn();
  const onUploadFail = vi.fn();
  const onRemove = vi.fn();
  const { wrapper } = makeWrapper();
  const utils = render(
    <ImageUploader
      images={[]}
      onUploadStart={onUploadStart}
      onUploadOk={onUploadOk}
      onUploadFail={onUploadFail}
      onRemove={onRemove}
      {...overrides}
    />,
    { wrapper },
  );
  return { ...utils, onUploadStart, onUploadOk, onUploadFail, onRemove };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ImageUploader — initial render', () => {
  it('renders the Image label + the `+ Image / Max 5` chip when zero images', () => {
    renderUploader();
    expect(screen.getByText('Image')).toBeInTheDocument();
    expect(screen.getByTestId('image-add')).toBeInTheDocument();
  });

  it('renders thumbnails for each provided image ref', () => {
    const imgs: ImageRef[] = [
      { id: 'a', storagePath: 'sender/a.png', status: 'ready' },
      { id: 'b', storagePath: 'sender/b.png', status: 'ready' },
    ];
    renderUploader({ images: imgs });
    expect(screen.getByTestId('image-thumb-a')).toBeInTheDocument();
    expect(screen.getByTestId('image-thumb-b')).toBeInTheDocument();
  });

  it('hides the `+ Image` chip when 5 images are uploaded (FR-007, ID-19/ID-38)', () => {
    const imgs: ImageRef[] = Array.from({ length: 5 }, (_, i) => ({
      id: `i-${i}`,
      storagePath: `sender/${i}.png`,
      status: 'ready' as const,
    }));
    renderUploader({ images: imgs });
    expect(screen.queryByTestId('image-add')).toBeNull();
  });
});

describe('ImageUploader — file type / size rejection (spec edge 25g + FR-009)', () => {
  it('rejects a non-image MIME with the localised Vietnamese toast', async () => {
    const { onUploadStart } = renderUploader();
    const fileInput = screen.getByTestId('image-file-input') as HTMLInputElement;

    // `userEvent.upload` filters by the input's `accept` attribute
    // even with `applyAccept: false` on some versions, so bypass it
    // entirely by dispatching a synthetic change event with the file
    // attached to `event.target.files`. That's what the real browser
    // does when the user picks a file through the OS dialog.
    const bad = new File(['x'], 'pic.gif', { type: 'image/gif' });
    Object.defineProperty(fileInput, 'files', { value: [bad], writable: false });
    fireEvent.change(fileInput);

    expect(onUploadStart).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/Unsupported file format/i),
    ).toBeInTheDocument();
  });

  it('rejects oversized files with the file-too-large toast', async () => {
    const { onUploadStart } = renderUploader();
    const fileInput = screen.getByTestId('image-file-input') as HTMLInputElement;

    // 11 MiB > 10 MiB cap.
    const tooBig = new File(
      [new Uint8Array(11 * 1024 * 1024)],
      'huge.png',
      { type: 'image/png' },
    );
    Object.defineProperty(fileInput, 'files', {
      value: [tooBig],
      writable: false,
    });
    fireEvent.change(fileInput);

    expect(onUploadStart).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/Image is too large/i),
    ).toBeInTheDocument();
  });
});

describe('ImageUploader — upload flow', () => {
  it('dispatches onUploadStart for each picked file', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({ data: { id: 'sender/x.png', storagePath: 'sender/x.png' } }),
      }),
    );
    const user = userEvent.setup();
    const { onUploadStart } = renderUploader();

    const ok = new File(['x'], 'a.png', { type: 'image/png' });
    await user.upload(screen.getByTestId('image-file-input'), ok);

    await waitFor(() => {
      expect(onUploadStart).toHaveBeenCalled();
    });
    // Signature: onUploadStart(localId, controller)
    const [localId, controller] = onUploadStart.mock.calls[0];
    expect(typeof localId).toBe('string');
    expect(controller).toBeInstanceOf(AbortController);
  });

  it('dispatches onUploadOk with the server-returned storagePath on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          data: { id: 'sender/abc.png', storagePath: 'sender/abc.png' },
        }),
      }),
    );
    const user = userEvent.setup();
    const { onUploadOk } = renderUploader();

    const ok = new File(['x'], 'a.png', { type: 'image/png' });
    await user.upload(screen.getByTestId('image-file-input'), ok);

    await waitFor(() => {
      expect(onUploadOk).toHaveBeenCalled();
    });
    const [, storagePath] = onUploadOk.mock.calls[0];
    expect(storagePath).toBe('sender/abc.png');
  });

  it('dispatches onUploadFail when the server returns an error envelope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: { code: 'invalid_payload', message: 'Bad upload.' },
        }),
      }),
    );
    const user = userEvent.setup();
    const { onUploadFail } = renderUploader();

    const ok = new File(['x'], 'a.png', { type: 'image/png' });
    await user.upload(screen.getByTestId('image-file-input'), ok);

    await waitFor(() => {
      expect(onUploadFail).toHaveBeenCalled();
    });
  });
});

describe('ImageUploader — remove flow', () => {
  it('fires onRemove with the image id when the chip x is clicked', async () => {
    const user = userEvent.setup();
    const { onRemove } = renderUploader({
      images: [{ id: 'a', storagePath: 'sender/a.png', status: 'ready' }],
    });
    await user.click(screen.getByTestId('image-remove-a'));
    expect(onRemove).toHaveBeenCalledWith('a');
  });

  it('aborts the in-flight controller when removing an `uploading` ref', async () => {
    const user = userEvent.setup();
    const controller = new AbortController();
    const abortSpy = vi.spyOn(controller, 'abort');
    renderUploader({
      images: [
        {
          id: 'a',
          storagePath: '',
          status: 'uploading',
          controller,
        },
      ],
    });
    await user.click(screen.getByTestId('image-remove-a'));
    expect(abortSpy).toHaveBeenCalled();
  });
});

describe('ImageUploader — pending + failed visual states', () => {
  it('marks uploading thumbs with data-status="uploading"', () => {
    const ctrl = new AbortController();
    renderUploader({
      images: [{ id: 'a', storagePath: '', status: 'uploading', controller: ctrl }],
    });
    expect(screen.getByTestId('image-thumb-a')).toHaveAttribute(
      'data-status',
      'uploading',
    );
  });

  it('marks failed thumbs with data-status="failed" + a failure overlay', () => {
    renderUploader({
      images: [{ id: 'a', storagePath: 'sender/a.png', status: 'failed' }],
    });
    expect(screen.getByTestId('image-thumb-a')).toHaveAttribute(
      'data-status',
      'failed',
    );
    expect(screen.getByTestId('image-thumb-failed-a')).toBeInTheDocument();
  });
});
