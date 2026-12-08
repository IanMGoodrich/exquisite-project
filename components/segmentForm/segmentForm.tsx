"use client";
import { useState, useRef, type FC, type MouseEventHandler } from "react";
import { useRouter } from "next/navigation";
import Button from "../button/button";
import CheatPanel from "../cheatPanel/cheatPanel";
import PellEditor from "../pellEditor/pellEditor";
import "./segmentForm.css";

type NextUserData = {
  userId: string;
  userName: string;
};

type SegmentFormProps = {
  userId: string;
  storyId: string;
  promptText?: string;
  isLast?: boolean;
  nextUser?: NextUserData | undefined;
};

/** Segment component */
const SegmentForm: FC<SegmentFormProps> = ({
  userId,
  storyId,
  promptText,
  isLast,
  nextUser,
}) => {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [content, setContent] = useState("");
  const [reveal, setReveal] = useState("");
  const detailRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [firstPass, setFirstPass] = useState(true);
  const [peeked, setPeeked] = useState(false);
  const hasContent =
    content
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;|&#160;/gi, " ")
      .trim().length > 0;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasContent) {
      setError("Segment content is required.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const result = await fetch(`/api/${userId}/stories/${storyId}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          authorId: userId,
          storyId,
          reveal,
          promptText,
          peeked,
        }),
      });

      if (result.ok) {
        setMessage("Segment added successfully");
        setTimeout(() => {
          router.push(`/${userId}`);
        }, 1500);
      } else {
        const responseBody: { error?: unknown } = await result.json();
        setError(
          typeof responseBody.error === "string"
            ? responseBody.error
            : `Request failed with status ${result.status}`,
        );
        setMessage("Unable to add segment.");
      }
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred",
      );
      setMessage("Unable to add segment.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReveal: React.MouseEventHandler<HTMLButtonElement> = (
    e,
  ) => {
    e.preventDefault();
    const selection = window.getSelection();
    const editorContent = document.querySelector(
      ".segment-form--editor .pell-content",
    );
    const isEditorSelection =
      selection?.rangeCount &&
      editorContent?.contains(selection.anchorNode) &&
      editorContent.contains(selection.focusNode);
    const highlightedText = isEditorSelection ? selection.toString().trim() : "";
    const detailElement = detailRef.current
      ? (detailRef.current as HTMLDetailsElement)
      : null;

    if (highlightedText) {
      setReveal(highlightedText);
      setFirstPass(false);
      if (detailElement) {
        detailElement.removeAttribute("open");
      }
    }
  };

  const handlePeek: MouseEventHandler<HTMLElement> = () => {
    setPeeked(true);
  };

  const createNewSegmentTemplate = () => {
    return (
      <section className="segment segment--create">
        {reveal && reveal.length > 0 && message === "" && (
          <div className="reveal-wrapper">
            <span>This is what the player will see:</span>
            <p>{`"${reveal}..."`}</p>
          </div>
        )}
        <CheatPanel userId={userId} storyId={storyId} onClick={handlePeek} />
        {message !== "" && (
          <div className="reveal-wrapper">
            <p className="segment--error">{error}</p>
            <p className="segment--message">{message}</p>
          </div>
        )}
        {error && message === "" && (
          <p id="content-error" className="segment--error" role="alert">
            {error}
          </p>
        )}
        {message === "" && (
          <form className="segment-form--form" onSubmit={handleSubmit}>
            <details className="segment-form--detail" open ref={detailRef}>
              <summary
                className={`button as-button segment-form--summary ${firstPass ? "hidden" : ""}`}
              >
                Open to review or change the reveal, or hit submit!
              </summary>
              {nextUser && !isLast && (
                <span className="segment-form--label">
                  You&apos;re writing for&nbsp;
                  <a href={`/${userId}/${nextUser.userId}/public`}>
                    {nextUser.userName}
                  </a>{" "}
                </span>
              )}
              <PellEditor
                id="content"
                className="segment-form--editor"
                label={
                  firstPass && nextUser && !isLast
                    ? `You're writing for ${nextUser.userName}`
                    : "enter your story segment here."
                }
                labelHidden
                placeholder="Write your story segment..."
                value=""
                errorMessage={message === "" ? error : undefined}
                onChange={(value) => {
                  setContent(value);
                  if (
                    value
                      .replace(/<[^>]*>/g, "")
                      .replace(/&nbsp;|&#160;/gi, " ")
                      .trim()
                  ) {
                    setError("");
                  }
                }}
                required
              />
            </details>
            <div className="form-buttons">
              {message === "" && (
                <>
                  {(reveal.length > 0 || isLast) && (
                    <Button type="submit" el="button" disabled={loading}>
                      {loading ? "...submission in progress" : "Submit"}
                    </Button>
                  )}
                  {reveal.length === 0 && !isLast && (
                    <Button
                    classes="create-reveal-button"
                      onClick={handleCreateReveal}
                      el="button"
                      disabled={!hasContent}
                    >
                      Select and Create Reveal
                    </Button>
                  )}
                  {reveal.length > 0 && !isLast && (
                    <Button classes="create-reveal-button" onClick={handleCreateReveal} el="button">
                      Correct Reveal
                    </Button>
                  )}
                </>
              )}
            </div>
          </form>
        )}
      </section>
    );
  };

  return (
    <section className="segment">
      <div className="segment--content">{createNewSegmentTemplate()}</div>
    </section>
  );
};

export default SegmentForm;
