"use client";

import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveArticle, type ArticleInput } from "@/app/article-actions";
import { buttonClass } from "@/components/ui/button-class";
import { inputClass } from "@/components/ui/field";
import { startProgress } from "@/components/ui/progress";
import { createClient } from "@/lib/supabase/client";
import { mediaUrl, uploadMedia, validateImage } from "@/lib/storage";
import type { ArticleStatus, Field } from "@/lib/types";

type Props = {
  userId: string;
  fields: Pick<Field, "id" | "name">[];
  initial?: Partial<ArticleInput> & { status?: ArticleStatus; review_note?: string | null };
};

const STATUS_LABEL: Record<ArticleStatus, string> = {
  draft: "Draft",
  pending: "In review",
  changes_requested: "Changes requested",
  published: "Published",
  rejected: "Not accepted",
};

export function ArticleEditor({ userId, fields, initial }: Props) {
  const router = useRouter();
  const [id, setId] = useState(initial?.id);
  const [status, setStatus] = useState<ArticleStatus>(initial?.status ?? "draft");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [dek, setDek] = useState(initial?.dek ?? "");
  const [fieldId, setFieldId] = useState(initial?.field_id ?? "");
  const [language, setLanguage] = useState<"en" | "bn">(initial?.language ?? "en");
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "));
  const [cover, setCover] = useState<string | null>(initial?.cover_url ?? null);
  const [coverAlt, setCoverAlt] = useState(initial?.cover_alt ?? "");
  const [uploading, setUploading] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"draft" | "submit" | null>(null);
  const [, startTransition] = useTransition();
  const coverInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const locked = status === "published" || status === "pending";

  const editor = useEditor({
    immediatelyRender: false,
    editable: !locked,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Image.configure({ inline: false }),
      Placeholder.configure({ placeholder: "Start writing. Use the toolbar for headings, bold, italic, underline, links and images." }),
    ],
    content: initial?.content_html || "",
    editorProps: { attributes: { class: "prose-ssa", lang: language } },
    onUpdate: () => setDirty(true),
  });

  useEffect(() => {
    editor?.setOptions({ editorProps: { attributes: { class: "prose-ssa", lang: language } } });
  }, [editor, language]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const touch = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setDirty(true);
  };

  const upload = async (file: File, kind: "cover" | "inline") => {
    const problem = validateImage(file);
    if (problem) {
      setError(problem);
      return null;
    }
    setUploading(kind);
    setError(null);
    try {
      const { url } = await uploadMedia(createClient(), userId, file, "articles");
      return url;
    } catch (e) {
      setError(`Upload failed: ${(e as Error).message}`);
      return null;
    } finally {
      setUploading(null);
    }
  };

  const save = async (intent: "draft" | "submit") => {
    if (!editor) return;
    setBusy(intent);
    setError(null);
    setFieldErrors({});
    const res = await saveArticle(
      {
        id,
        title,
        dek,
        field_id: fieldId,
        language,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        cover_url: cover,
        cover_alt: coverAlt,
        content_html: editor.getHTML(),
        content_json: editor.getJSON(),
      },
      intent,
    );
    setBusy(null);
    if (!res.ok) {
      setError(res.error);
      setFieldErrors(res.fieldErrors ?? {});
      return;
    }
    setDirty(false);
    setSavedAt(res.savedAt);
    setStatus(res.status as ArticleStatus);
    if (!id) {
      setId(res.id);
      window.history.replaceState(null, "", `/magazine/write/${res.id}`);
    }
    if (intent === "submit") {
      startProgress();
      startTransition(() => router.push("/magazine/me?submitted=1"));
    }
  };

  // Ctrl/Cmd+S saves a draft.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!locked) void save("draft");
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const words = useEditorState({
    editor,
    selector: (s) => (s.editor ? s.editor.getText().split(/\s+/).filter(Boolean).length : 0),
  }) ?? 0;

  return (
    <div className="pb-24">
      {/* Status bar */}
      <div className="sticky top-[var(--header-h)] z-30 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-3 px-5 py-2.5">
          <div className="flex items-center gap-3 text-[13px]">
            <span className={`px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.08em] ${status === "changes_requested" ? "bg-warn text-white" : status === "published" ? "bg-ok text-white" : "bg-ink text-paper"}`}>
              {STATUS_LABEL[status]}
            </span>
            <span className="text-mute">
              {busy === "draft" ? "Saving…" : dirty ? "Unsaved changes" : savedAt ? `Saved ${new Date(savedAt).toLocaleTimeString()}` : id ? "All changes saved" : "New article"}
            </span>
            <span className="hidden text-mute sm:inline">· {words} words</span>
          </div>
          <div className="flex gap-2">
            {!locked && (
              <>
                <button type="button" onClick={() => save("draft")} disabled={!!busy} className={buttonClass("ghost", "h-9 px-4 text-[13px]")}>
                  {busy === "draft" && <span className="spinner" />} Save draft
                </button>
                <button type="button" onClick={() => save("submit")} disabled={!!busy} className={buttonClass("primary", "h-9 px-4 text-[13px]")}>
                  {busy === "submit" && <span className="spinner" />} {busy === "submit" ? "Submitting…" : "Submit for review"}
                </button>
              </>
            )}
            {status === "published" && initial?.title && (
              <Link href="/magazine/me" className={buttonClass("ghost", "h-9 px-4 text-[13px]")}>Back to my articles</Link>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1100px] px-5 pt-8">
        {initial?.review_note && status === "changes_requested" && (
          <div className="mb-8 border-l-4 border-warn bg-card p-4">
            <p className="eyebrow !text-warn">Reviewer note</p>
            <p className="mt-1 text-[15px]">{initial.review_note}</p>
          </div>
        )}
        {locked && (
          <div className="mb-8 border-l-4 border-ink bg-card p-4 text-[15px]">
            {status === "pending" ? "This article is with a reviewer, so it can't be edited right now." : "This article is published. Ask a reviewer if it needs a correction."}
          </div>
        )}
        {error && (
          <div className="mb-6 border-l-4 border-signal bg-card p-4 text-[14px] text-signal" role="alert">
            {error}
          </div>
        )}

        <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
          <div>
            <textarea
              value={title}
              onChange={(e) => touch(setTitle)(e.target.value.replace(/\n/g, ""))}
              placeholder="Title"
              rows={1}
              disabled={locked}
              lang={language}
              aria-label="Title"
              aria-invalid={!!fieldErrors.title}
              className="display block w-full resize-none bg-transparent text-5xl placeholder:text-ink/20 focus:outline-none md:text-6xl [field-sizing:content]"
            />
            {fieldErrors.title && <p className="mt-1 text-[13px] text-signal">{fieldErrors.title}</p>}
            <div className="mt-5 border-l-2 border-signal pl-4">
              <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-signal">Short intro</span>
              <textarea
                value={dek}
                onChange={(e) => touch(setDek)(e.target.value.replace(/\n/g, "").slice(0, 280))}
                placeholder="One or two sentences that make people want to read. Shown on article cards and under the title."
                rows={2}
                disabled={locked}
                lang={language}
                aria-label="Short intro"
                className="mt-1 block w-full resize-none bg-transparent font-serif text-xl text-ink-2 placeholder:text-ink/30 focus:outline-none md:text-[22px] [field-sizing:content]"
              />
              <span className="flex justify-between text-[12px] text-mute">
                <span className="text-signal">{fieldErrors.dek}</span>
                <span>{dek.length}/280</span>
              </span>
            </div>

            {!locked && editor && (
              <Toolbar
                editor={editor}
                uploading={uploading === "inline"}
                onImage={() => imageInput.current?.click()}
              />
            )}
            <input
              ref={imageInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f || !editor) return;
                const url = await upload(f, "inline");
                if (url) editor.chain().focus().setImage({ src: url, alt: "" }).run();
              }}
            />
            <div className={`mt-4 min-h-[50vh] border-t border-line pt-6 ${fieldErrors.body ? "border-signal" : ""}`}>
              {editor && !locked && <SelectionMenu editor={editor} />}
              <EditorContent editor={editor} />
              {!editor && <div className="skeleton h-64" />}
            </div>
            {fieldErrors.body && <p className="mt-2 text-[13px] text-signal">{fieldErrors.body}</p>}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-[calc(var(--header-h)+4rem)] lg:self-start">
            <label className="block">
              <span className="eyebrow mb-1.5 block !text-ink">Field</span>
              <select value={fieldId} onChange={(e) => touch(setFieldId)(e.target.value)} disabled={locked} className={inputClass} aria-invalid={!!fieldErrors.field_id}>
                <option value="">Choose a field</option>
                {fields.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              {fieldErrors.field_id && <span className="mt-1 block text-[13px] text-signal">{fieldErrors.field_id}</span>}
            </label>

            <div>
              <span className="eyebrow mb-1.5 block !text-ink">Language</span>
              <div className="flex border border-ink" role="group">
                {(["en", "bn"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    disabled={locked}
                    aria-pressed={language === l}
                    onClick={() => touch(setLanguage)(l)}
                    className={`flex-1 py-2 text-[13px] font-medium ${language === l ? "bg-ink text-paper" : "hover:bg-paper-2"}`}
                  >
                    {l === "en" ? "English" : "বাংলা"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="eyebrow mb-1.5 block !text-ink">Cover image</span>
              {cover ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(cover)!} alt="" className="aspect-[4/3] w-full object-cover" />
                  {!locked && (
                    <button type="button" onClick={() => touch(setCover)(null)} className="absolute right-2 top-2 bg-paper px-2 py-1 text-[12px] font-medium hover:bg-signal hover:text-white">
                      Remove
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={locked || uploading === "cover"}
                  onClick={() => coverInput.current?.click()}
                  className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 border border-dashed border-ink/40 text-[13px] text-mute hover:border-ink hover:text-ink"
                >
                  {uploading === "cover" ? <><span className="spinner" /> Uploading…</> : <>+ Upload cover<span className="text-[11px]">JPG, PNG or WebP, up to 5 MB</span></>}
                </button>
              )}
              <input
                ref={coverInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  const url = await upload(f, "cover");
                  if (url) touch(setCover)(url);
                }}
              />
              {cover && (
                <input value={coverAlt} onChange={(e) => touch(setCoverAlt)(e.target.value)} disabled={locked} placeholder="Describe the image (caption / alt text)" className={`${inputClass} mt-2 h-10 text-[13px]`} />
              )}
              <p className="mt-1.5 text-[12px] text-mute">No cover? We generate one in your field&apos;s colour.</p>
            </div>

            <label className="block">
              <span className="eyebrow mb-1.5 block !text-ink">Tags</span>
              <input value={tags} onChange={(e) => touch(setTags)(e.target.value)} disabled={locked} placeholder="black holes, gravity" className={inputClass} />
              <span className="mt-1 block text-[12px] text-mute">Comma separated, up to 8.</span>
            </label>

            <div className="border-t border-line pt-4 text-[13px] leading-relaxed text-ink-2">
              <p className="eyebrow mb-2 !text-ink">Before you submit</p>
              <ul className="list-[square] space-y-1 pl-4">
                <li>At least 150 words, in your own words.</li>
                <li>Link your sources.</li>
                <li>Only upload images you may use.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Toolbar({ editor, onImage, uploading }: { editor: Editor; onImage: () => void; uploading: boolean }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      code: e.isActive("codeBlock"),
    }),
  });

  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", prev ?? "https://");
    if (url === null) return;
    if (url.trim() === "" || url === "https://") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const B = ({ on, label, onClick, children }: { on?: boolean; label: string; onClick: () => void; children: React.ReactNode }) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-9 min-w-9 items-center justify-center px-2 text-[14px] ${on ? "bg-ink text-paper" : "hover:bg-paper-2"}`}
    >
      {children}
    </button>
  );
  const sep = <span className="mx-1 h-5 w-px bg-line" aria-hidden />;

  return (
    <div className="sticky top-[calc(var(--header-h)+3.25rem)] z-20 mt-8 flex flex-wrap items-center border border-ink bg-card" role="toolbar" aria-label="Formatting">
      <B on={s?.h2} label="Heading" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</B>
      <B on={s?.h3} label="Subheading" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>H3</B>
      {sep}
      <B on={s?.bold} label="Bold (Ctrl+B)" onClick={() => editor.chain().focus().toggleBold().run()}><b>B</b></B>
      <B on={s?.italic} label="Italic (Ctrl+I)" onClick={() => editor.chain().focus().toggleItalic().run()}><i className="font-serif">I</i></B>
      <B on={s?.underline} label="Underline (Ctrl+U)" onClick={() => editor.chain().focus().toggleUnderline().run()}><u>U</u></B>
      <B on={s?.strike} label="Strikethrough" onClick={() => editor.chain().focus().toggleStrike().run()}><s>S</s></B>
      <B on={s?.link} label="Link" onClick={setLink}>Link</B>
      {sep}
      <B on={s?.bullet} label="Bulleted list" onClick={() => editor.chain().focus().toggleBulletList().run()}>• List</B>
      <B on={s?.ordered} label="Numbered list" onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. List</B>
      <B on={s?.quote} label="Quote" onClick={() => editor.chain().focus().toggleBlockquote().run()}>“ ”</B>
      <B on={s?.code} label="Code block" onClick={() => editor.chain().focus().toggleCodeBlock().run()}>{"</>"}</B>
      <B label="Divider" onClick={() => editor.chain().focus().setHorizontalRule().run()}>—</B>
      {sep}
      <B label="Insert image" onClick={onImage}>{uploading ? <span className="spinner" /> : "Image"}</B>
      <span className="ml-auto flex">
        <B label="Undo" onClick={() => editor.chain().focus().undo().run()}>↶</B>
        <B label="Redo" onClick={() => editor.chain().focus().redo().run()}>↷</B>
      </span>
    </div>
  );
}

/** Small floating toolbar on selected text: the quickest way to format. */
function SelectionMenu({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      link: e.isActive("link"),
      h2: e.isActive("heading", { level: 2 }),
    }),
  });
  const btn = (on: boolean | undefined) =>
    `flex h-8 min-w-8 items-center justify-center px-2 text-[13px] ${on ? "bg-signal text-white" : "text-paper hover:bg-ink-2"}`;
  const link = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", prev ?? "https://");
    if (url === null) return;
    if (!url.trim() || url === "https://") editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };
  return (
    <BubbleMenu editor={editor} className="flex items-center bg-ink shadow-lg">
      <button type="button" className={btn(s?.bold)} onClick={() => editor.chain().focus().toggleBold().run()} aria-label="Bold"><b>B</b></button>
      <button type="button" className={btn(s?.italic)} onClick={() => editor.chain().focus().toggleItalic().run()} aria-label="Italic"><i className="font-serif">I</i></button>
      <button type="button" className={btn(s?.underline)} onClick={() => editor.chain().focus().toggleUnderline().run()} aria-label="Underline"><u>U</u></button>
      <button type="button" className={btn(s?.link)} onClick={link} aria-label="Link">Link</button>
      <button type="button" className={btn(s?.h2)} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} aria-label="Heading">H2</button>
    </BubbleMenu>
  );
}
