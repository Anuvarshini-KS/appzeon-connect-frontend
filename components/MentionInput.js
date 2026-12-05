"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { Avatar } from "./ui";

export function MentionInput({ value, onChange, taskId, placeholder = "Write a comment... use @ to mention", disabled }) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState("");
  const [atPos, setAtPos] = useState(-1);
  const inputRef = useRef(null);
  const boxRef = useRef(null);

  function detectMention(text, cursorPos) {
    const before = text.slice(0, cursorPos);
    const at = before.lastIndexOf("@");
    if (at === -1) return;
    // ensure @ is at start or after space
    const charBeforeAt = at === 0 ? " " : before[at - 1];
    if (!/\s/.test(charBeforeAt)) return;
    const afterAt = before.slice(at + 1);
    if (!/^\w*$/.test(afterAt)) return;
    setAtPos(at);
    setQuery(afterAt);
    setOpen(true);
  }

  async function fetchSuggestions(q) {
    try {
      const data = await api.mentions.suggestions(q || "", taskId);
      setSuggestions(data.items || []);
      setActive(0);
    } catch {
      setSuggestions([]);
    }
  }

  useEffect(() => {
    if (open) fetchSuggestions(query);
    else setSuggestions([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, query, taskId]);

  useEffect(() => {
    function onClickOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function insertMention(person) {
    const firstName = (person.name || "").split(" ")[0];
    const mention = `@${firstName} `;
    const before = value.slice(0, atPos);
    const afterCursor = value.slice(atPos + 1 + query.length);
    const next = `${before}${mention}${afterCursor}`;
    onChange(next);
    setOpen(false);
    setAtPos(-1);
    // restore focus after insertion
    setTimeout(() => {
      if (inputRef.current) {
        const pos = before.length + mention.length;
        inputRef.current.focus();
        try { inputRef.current.setSelectionRange(pos, pos); } catch {}
      }
    }, 0);
  }

  function onKeyDown(e) {
    if (!open || !suggestions.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((v) => (v + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((v) => (v - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      if (suggestions[active]) {
        e.preventDefault();
        insertMention(suggestions[active]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={boxRef} className="relative flex h-10 min-w-0 flex-1 items-stretch">
      <input
        ref={inputRef}
        type="text"
        className="box-border h-10 w-full rounded-xl border border-[#e7e2f3] bg-white px-3 text-sm text-[#221c33] outline-none focus:border-[#6d5efc] focus:ring-0"
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.value);
          detectMention(e.target.value, e.target.selectionStart);
          if (!e.target.value.slice(0, e.target.selectionStart).includes("@")) setOpen(false);
        }}
        onKeyDown={onKeyDown}
      />
      {open && suggestions.length > 0 && (
        <div className="absolute bottom-full left-0 z-30 mb-2 w-64 overflow-hidden rounded-2xl border border-[#e7e2f3] bg-white shadow-xl">
          <p className="bg-[#f7f5ff] px-3 py-2 text-xs font-medium text-[#6b6b7a]">Mention</p>
          <ul className="max-h-56 overflow-auto py-1">
            {suggestions.map((person, idx) => (
              <li key={person.id}>
                <button
                  type="button"
                  onClick={() => insertMention(person)}
                  onMouseEnter={() => setActive(idx)}
                  className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${idx === active ? "bg-[#f4f1fb]" : "hover:bg-slate-50"}`}
                >
                  <Avatar name={person.name} size={24} />
                  <span>
                    <span className="block font-medium text-[#221c33]">{person.name}</span>
                    <span className="block text-xs text-slate-400">@{person.first_name || person.name.split(" ")[0]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {open && suggestions.length === 0 && query !== undefined && (
        <div className="absolute bottom-full left-0 z-30 mb-2 w-64 rounded-2xl border border-[#e7e2f3] bg-white px-3 py-2 text-sm text-slate-400 shadow-xl">
          No matches for @{query}
        </div>
      )}
    </div>
  );
}

export function renderMentions(text) {
  if (!text) return null;
  const parts = text.split(/(@\w+)/g);
  return parts.map((part, i) =>
    part.startsWith("@") ? (
      <span key={i} className="rounded-md bg-[#efe9ff] px-1 font-medium text-[#6d5efc]">{part}</span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}
