/** Símbolo do MedBasic: um M em cortes, como uma tomografia. Usa a cor do texto. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" className={className} aria-hidden="true">
      <path d="M4 31.5V10Q4 4 10 4H23Q26.5 4 28.8 7L50 31.5L71.2 7Q73.5 4 77 4H90Q96 4 96 10V31.5Z" />
      <path d="M4 37.5H96V62.5H72V38.4L52.5 60.9Q50 62.9 47.5 60.9L28 38.4V62.5H4Z" />
      <path d="M4 68.5H28V94Q28 96 26 96H6Q4 96 4 94Z" />
      <path d="M72 68.5H96V94Q96 96 94 96H74Q72 96 72 94Z" />
    </svg>
  );
}
