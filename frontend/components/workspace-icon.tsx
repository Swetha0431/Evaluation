const paths = {
  people: "M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M13.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M17 5a3 3 0 0 1 0 6 M19 14q3 1 3 5",
  spark: "m11 3 2.2 6.8L20 12l-6.8 2.2L11 21l-2.2-6.8L2 12l6.8-2.2z M19 2v4 M17 4h4",
  shortlist: "M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M3 21v-2a5 5 0 0 1 5-5h4 M15 16l2 2 5-6",
  upload: "M12 15V3 M7 8l5-5 5 5 M4 15v5h16v-5",
  calendar: "M3 6h18v15H3z M7 3v5 M17 3v5 M3 11h18",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  collapse: "M4 5h16v14H4z M9 5v14 M16 9l-3 3 3 3",
  jobs: "M3 7h18v13H3z M8 7V4h8v3 M3 12q9 4 18 0 M12 12v4",
  review: "M4 3h16v18H4z M8 8h8 M8 12h6 M8 16l2 2 5-5",
  exit: "M10 4H4v16h6 M9 12h12 M16 7l5 5-5 5",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6",
  add: "M4 12h16 M12 4v16",
  right: "M9 6l6 6-6 6",
};
export default function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
