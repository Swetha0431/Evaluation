import { text as copy } from "../constants/text/common";
export function Brand() {
  return (
    <a href="/" className="rw-brand" aria-label={copy.rolewiseHome}>
      <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#006b57" />
        <path fill="#efffdc" d="M9 9h10v10H9zm0 13h10v10H9zm13-13h9a10 10 0 0 1-9 10zm0 13a10 10 0 0 1 10 10H22z" />
      </svg>
      {copy.rolewise}
    </a>
  );
}

export function Arrow() {
  return <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M2 10h15m-6-6 6 6-6 6" /></svg>;
}
