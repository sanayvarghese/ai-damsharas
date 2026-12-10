export default function CodeTicket({
  code,
  small,
}: {
  code: string;
  small?: boolean;
}) {
  return (
    <div className={`code-ticket${small ? " small" : ""}`}>
      {code.split("").map((c, i) => (
        <span key={`${c}-${i}`}>{c}</span>
      ))}
    </div>
  );
}
