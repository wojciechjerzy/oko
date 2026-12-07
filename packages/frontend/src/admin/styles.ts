import {css} from "lit";

/** Wspólne style sekcji panelu: nagłówek, karta, formularz, przyciski i komunikaty. */
export const viewStyles = css`
    h2 {
        margin: 0 0 8px;
        font-size: 22px;
        font-weight: 600;
    }

    .lead {
        margin: 0 0 20px;
        color: var(--muted);
        line-height: 1.5;
    }

    .card {
        background: var(--panel);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 16px 20px;
    }

    dl {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 10px 24px;
        margin: 0 0 16px;
    }

    dt {
        color: var(--muted);
    }

    dd {
        margin: 0;
        overflow-wrap: anywhere;
    }

    form {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }

    label {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-weight: 500;
    }

    .hint {
        color: var(--muted);
        font-size: 13px;
        font-weight: 400;
    }

    input {
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid var(--border);
        background: var(--bg);
        color: var(--text);
        font: inherit;
    }

    input:focus {
        outline: none;
        border-color: var(--accent);
    }

    .actions {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
    }

    button, .button {
        display: inline-block;
        text-decoration: none;
        padding: 8px 16px;
        border-radius: 8px;
        border: 1px solid var(--border);
        background: transparent;
        color: var(--text);
        font: inherit;
        cursor: pointer;
    }

    button:hover:not(:disabled), .button:hover {
        border-color: var(--accent);
    }

    .primary {
        background: var(--accent);
        border-color: var(--accent);
        color: #1a1405;
        font-weight: 600;
    }

    button:disabled {
        opacity: 0.5;
        cursor: default;
    }

    .card p {
        margin: 16px 0 0;
    }

    .card p:first-child {
        margin-top: 0;
    }

    input[name="code"] {
        font-family: ui-monospace, monospace;
        font-size: 20px;
        letter-spacing: 2px;
        text-transform: uppercase;
    }

    .ok {
        color: var(--ok);
    }

    .error {
        color: var(--danger);
    }

    .muted {
        color: var(--muted);
    }
`;
