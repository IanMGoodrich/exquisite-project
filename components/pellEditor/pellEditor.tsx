"use client";

import { useEffect, useRef, type FC } from "react";
import { init } from "pell";
import "./pellEditor.css";

type PellEditorProps = {
  value: string;
  onChange: (content: string) => void;
  placeholder?: string;
  id?: string;
  label?: string;
  labelHidden?: boolean;
  required?: boolean;
  errorMessage?: string;
  className?: string;
};

const PellEditor: FC<PellEditorProps> = ({
  value,
  onChange,
  placeholder = "Enter text...",
  id = "pell-editor",
  label,
  labelHidden = false,
  required = false,
  errorMessage,
  className = "",
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const initialValueRef = useRef(value);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const editorElement = editorRef.current;
    if (!editorElement) return;

    init({
      element: editorElement,
      onChange: (html: string) => {
        onChangeRef.current(html);
      },
      defaultParagraphSeparator: "div",
      styleWithCSS: false,
      actions: [
        "bold",
        "italic",
        "underline",
        "strikethrough",
        "heading1",
        "heading2",
        "paragraph",
      ],
    });

    const toolbar = editorElement.querySelector<HTMLDivElement>(".pell-actionbar");
    const contentDiv = editorElement.querySelector<HTMLDivElement>(".pell-content");
    if (!toolbar || !contentDiv) return;

    contentRef.current = contentDiv;
    contentDiv.innerHTML = initialValueRef.current;
    toolbar.setAttribute("role", "toolbar");
    toolbar.setAttribute("aria-label", "Text formatting options");
    toolbar.setAttribute("aria-orientation", "horizontal");

    const buttons = Array.from(
      toolbar.querySelectorAll<HTMLButtonElement>("button"),
    );
    const observers: MutationObserver[] = [];
    const toggleButtonTitles = new Set([
      "Bold",
      "Italic",
      "Underline",
      "Strike-through",
    ]);

    buttons.forEach((button, index) => {
      button.setAttribute("aria-label", button.title);
      button.tabIndex = index === 0 ? 0 : -1;

      if (toggleButtonTitles.has(button.title)) {
        const syncPressedState = () => {
          button.setAttribute(
            "aria-pressed",
            String(button.classList.contains("pell-button-selected")),
          );
        };
        syncPressedState();
        const observer = new MutationObserver(syncPressedState);
        observer.observe(button, {
          attributes: true,
          attributeFilter: ["class"],
        });
        observers.push(observer);
      }
    });

    const handleToolbarKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== "ArrowLeft" &&
        event.key !== "ArrowRight" &&
        event.key !== "Home" &&
        event.key !== "End"
      ) {
        return;
      }

      const currentIndex = buttons.indexOf(event.target as HTMLButtonElement);
      if (currentIndex < 0) return;

      event.preventDefault();
      const nextIndex =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? buttons.length - 1
            : (currentIndex +
                (event.key === "ArrowRight" ? 1 : buttons.length - 1)) %
              buttons.length;
      buttons.forEach((button, index) => {
        button.tabIndex = index === nextIndex ? 0 : -1;
      });
      buttons[nextIndex]?.focus();
    };

    toolbar.addEventListener("keydown", handleToolbarKeyDown);

    return () => {
      toolbar.removeEventListener("keydown", handleToolbarKeyDown);
      observers.forEach((observer) => observer.disconnect());
      editorElement.replaceChildren();
      contentRef.current = null;
    };
  }, []);

  useEffect(() => {
    const contentDiv = contentRef.current;
    if (!contentDiv) return;

    contentDiv.id = `${id}-content`;
    contentDiv.setAttribute("role", "textbox");
    contentDiv.setAttribute("aria-multiline", "true");
    contentDiv.setAttribute("aria-label", label ?? placeholder);
    contentDiv.setAttribute("data-placeholder", placeholder);
    editorRef.current
      ?.querySelectorAll<HTMLButtonElement>(".pell-button")
      .forEach((button) => {
        button.setAttribute("aria-controls", `${id}-content`);
      });
    if (required) {
      contentDiv.setAttribute("aria-required", "true");
    } else {
      contentDiv.removeAttribute("aria-required");
    }

    if (errorMessage) {
      contentDiv.setAttribute("aria-invalid", "true");
      contentDiv.setAttribute("aria-describedby", `${id}-error`);
    } else {
      contentDiv.removeAttribute("aria-invalid");
      contentDiv.removeAttribute("aria-describedby");
    }
  }, [errorMessage, id, label, placeholder, required]);

  return (
    <div className={`pell-editor-wrapper ${className}`.trim()}>
      {label && !labelHidden && (
        <label htmlFor={`${id}-content`}>
          {label}
          {required && <span className="required">*</span>}
        </label>
      )}
      <div
        ref={editorRef}
        id={id}
        className="pell-editor"
        data-placeholder={placeholder}
      />
    </div>
  );
};

export default PellEditor;
