import Image from 'next/image';

/**
 * **STATIC VISUAL SHELL** — Viết Kudo (Send-Kudos) modal.
 *
 * This is the layout / pixel-fidelity scaffold generated from Figma
 * frame `ihQ26W78P2` (`520:11647` "Viết KUDO" instance). It renders the
 * modal content WITHOUT the surrounding Dialog overlay (the page route
 * that mounts it owns backdrop / focus trap / open state).
 *
 * **Out of scope here** — every interactive concern (state, validation,
 * `@mention`, image upload, TipTap editor, submit, anonymous toggle):
 * those land in the subsequent /momorph.implement tasks per
 * `tasks.md` T025..T060. The buttons and inputs render decoratively.
 *
 * **Spec/Figma drift flagged** — the Figma frame includes a `Danh hiệu`
 * (Award title) field between B (recipient) and the textarea that is
 * NOT documented in `spec.md` (the original `list_design_items` call
 * didn't surface it). It's a required field with the helper text
 * `Ví dụ: Người truyền động lực cho tôi. Danh hiệu sẽ hiển thị làm
 * tiêu đề Kudos của bạn.`. The toolbar also shows a `Tiêu chuẩn cộng
 * đồng` link (right-aligned, coral text) absent from the spec. Both
 * are rendered visually here; reconcile with the spec in a follow-up.
 */
export function WriteKudoModal() {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="write-kudo-title"
      className="flex w-[752px] flex-col gap-8 rounded-3xl bg-[var(--color-kudos-card)] p-10 font-[var(--font-montserrat)]"
    >
      {/* A — Title */}
      <h2
        id="write-kudo-title"
        className="w-full text-center text-[32px] font-bold leading-[40px] text-[var(--color-kudos-card-fg)]"
      >
        Gửi lời cám ơn và ghi nhận đến đồng đội
      </h2>

      {/* B — Người nhận */}
      <FormRow label="Người nhận">
        <SearchInput placeholder="Tìm kiếm" />
      </FormRow>

      {/*
        Danh hiệu — NEW field surfaced by the Figma frame, not in spec.md.
        Layout: same row pattern as B (label + input) plus a helper
        text underneath.
      */}
      <div className="flex w-full flex-col gap-1">
        <FormRow label="Danh hiệu">
          <SearchInput placeholder="Dành tặng một danh hiệu cho đồng đội" />
        </FormRow>
        <p className="ml-[162px] text-base font-bold leading-6 text-[#999] [letter-spacing:0.15px]">
          Ví dụ: Người truyền động lực cho tôi.
          <br />
          Danh hiệu sẽ hiển thị làm tiêu đề Kudos của bạn.
        </p>
      </div>

      {/* Content — C toolbar + D textarea + D.1 hint + E hashtag + F images */}
      <div className="flex w-full flex-col gap-6">
        {/* Toolbar + textarea wrapper (Nhập kudo) */}
        <div className="flex w-full flex-col items-end gap-1">
          {/* C toolbar above textarea, D textarea below — sharing the bordered container shape via rounded corners */}
          <div className="w-full">
            <ToolbarRow />
            <TextArea placeholder="Hãy gửi gắm lời cám ơn và ghi nhận đến đồng đội tại đây nhé!" />
          </div>
          {/* D.1 hint */}
          <p className="w-full text-center text-base font-bold leading-6 text-[var(--color-kudos-card-fg)] [letter-spacing:0.5px]">
            Bạn có thể “@ + tên” để nhắc tới đồng nghiệp khác
          </p>
        </div>

        {/* E — Hashtag row */}
        <FormRow label="Hashtag">
          <div className="flex items-center">
            <ChipButton label="Hashtag" sub="Tối đa 5" />
          </div>
        </FormRow>

        {/* F — Image row */}
        <div className="flex w-full items-center gap-4">
          <span className="w-[146px] shrink-0 text-[22px] font-bold leading-7 text-[var(--color-kudos-card-fg)]">
            Image
          </span>
          <div className="flex items-center gap-4">
            <Thumbnail />
            <Thumbnail />
            <Thumbnail />
            <Thumbnail />
            <Thumbnail />
            <ChipButton label="Image" sub="Tối đa 5" />
          </div>
        </div>
      </div>

      {/* G — Gửi ẩn danh checkbox */}
      <label className="flex w-full items-center gap-4 cursor-pointer">
        <span
          aria-hidden="true"
          className="inline-block h-6 w-6 rounded border border-[#999] bg-white"
        />
        <span className="text-[22px] font-bold leading-7 text-[#999]">
          Gửi lời cám ơn và ghi nhận ẩn danh
        </span>
      </label>

      {/* H — Footer */}
      <div className="flex w-full items-stretch gap-6">
        <button
          type="button"
          className="flex items-center justify-center gap-2 rounded border border-[#998C5F] bg-[rgba(255,234,158,0.10)] px-10 py-4"
        >
          <span className="text-base font-bold leading-6 text-[var(--color-kudos-card-fg)]">
            Hủy
          </span>
          <Image
            src="/assets/sun-kudos/icons/write-kudo-modal/close.svg"
            alt=""
            width={24}
            height={24}
          />
        </button>
        <button
          type="button"
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#FFEA9E] p-4"
        >
          <span className="text-base font-bold leading-6 text-[var(--color-kudos-card-fg)]">
            Gửi
          </span>
          <Image
            src="/assets/sun-kudos/icons/write-kudo-modal/send.svg"
            alt=""
            width={24}
            height={24}
          />
        </button>
      </div>
    </div>
  );
}

/**
 * Label + input layout shared by B (Người nhận) and Danh hiệu rows.
 * Label is fixed 146px wide; input fills the rest with gap 16.
 */
function FormRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex w-full items-center gap-4">
      <div className="flex w-[146px] shrink-0 items-center gap-0.5">
        <span className="text-[22px] font-bold leading-7 text-[var(--color-kudos-card-fg)]">
          {label}
        </span>
        <span className="text-base font-bold leading-5 text-[#CF1322]">*</span>
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

/**
 * White rounded-8 input with placeholder + chevron-down on the right.
 * Used by B (recipient) and Danh hiệu.
 */
function SearchInput({ placeholder }: { placeholder: string }) {
  return (
    <div className="flex w-full items-center justify-between rounded-lg border border-[#998C5F] bg-white px-6 py-4">
      <span className="text-base font-bold leading-6 text-[#999] [letter-spacing:0.15px]">
        {placeholder}
      </span>
      <Image
        src="/assets/sun-kudos/icons/write-kudo-modal/chevron-down.svg"
        alt=""
        width={24}
        height={24}
        aria-hidden="true"
      />
    </div>
  );
}

/** Six toolbar icon buttons (C.1–C.6) + a right-aligned community-standards link. */
function ToolbarRow() {
  const tools: Array<{ src: string; alt: string; rounded?: string }> = [
    {
      src: '/assets/sun-kudos/icons/write-kudo-modal/bold.svg',
      alt: 'Bold',
      rounded: 'rounded-tl-lg',
    },
    {
      src: '/assets/sun-kudos/icons/write-kudo-modal/italic.svg',
      alt: 'Italic',
    },
    {
      src: '/assets/sun-kudos/icons/write-kudo-modal/strikethrough.svg',
      alt: 'Strikethrough',
    },
    {
      src: '/assets/sun-kudos/icons/write-kudo-modal/number-list.svg',
      alt: 'Number list',
    },
    {
      src: '/assets/sun-kudos/icons/write-kudo-modal/link.svg',
      alt: 'Link',
    },
    {
      src: '/assets/sun-kudos/icons/write-kudo-modal/quote.svg',
      alt: 'Quote',
    },
  ];
  return (
    <div className="flex w-full items-center">
      {tools.map((t) => (
        <button
          key={t.alt}
          type="button"
          aria-label={t.alt}
          className={`flex h-10 items-center justify-center border border-r-0 border-[#998C5F] bg-transparent px-4 py-2.5 last:border-r ${t.rounded ?? ''}`}
        >
          <Image src={t.src} alt="" width={24} height={24} />
        </button>
      ))}
      <button
        type="button"
        className="flex h-10 flex-1 items-center justify-end rounded-tr-lg border border-l-0 border-[#998C5F] bg-transparent px-4 py-2.5"
      >
        <span className="text-base font-bold leading-6 text-[#E46060] [letter-spacing:0.15px]">
          Tiêu chuẩn cộng đồng
        </span>
      </button>
    </div>
  );
}

/** D textarea — bordered, white bg, 200px tall, with placeholder. */
function TextArea({ placeholder }: { placeholder: string }) {
  return (
    <textarea
      placeholder={placeholder}
      className="block h-[200px] min-h-[120px] w-full resize-none rounded-b-lg border border-t-0 border-[#998C5F] bg-white pl-6 pt-4 text-base font-bold leading-6 text-[var(--color-kudos-card-fg)] placeholder:text-[#999] [letter-spacing:0.15px] focus:outline-none"
    />
  );
}

/** Pill-shaped chip button used for both `+ Hashtag` (E) and `+ Image` (F.5). */
function ChipButton({ label, sub }: { label: string; sub: string }) {
  return (
    <button
      type="button"
      className="flex h-12 items-center gap-2 rounded-lg border border-[#998C5F] bg-white px-2 py-1"
    >
      <Image
        src="/assets/sun-kudos/icons/write-kudo-modal/plus.svg"
        alt=""
        width={24}
        height={24}
      />
      <span className="text-left text-[11px] font-bold leading-4 text-[#999] [letter-spacing:0.5px]">
        {label}
        <br />
        {sub}
      </span>
    </button>
  );
}

/** F.2–F.5 thumbnail — 80×80 sample image with a red close button overlay. */
function Thumbnail() {
  return (
    <div className="relative h-20 w-20 rounded-[18px] border border-[#998C5F] bg-white p-0">
      <Image
        src="/assets/sun-kudos/icons/write-kudo-modal/sample-image.png"
        alt=""
        width={80}
        height={80}
        className="h-20 w-20 rounded border border-[#FFEA9E] object-cover"
      />
      <button
        type="button"
        aria-label="Remove image"
        className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#D4271D] p-[1.43px]"
      >
        <Image
          src="/assets/sun-kudos/icons/write-kudo-modal/close-tiny.svg"
          alt=""
          width={17}
          height={17}
        />
      </button>
    </div>
  );
}
