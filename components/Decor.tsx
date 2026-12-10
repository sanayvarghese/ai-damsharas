import { CarIcon, ClapperIcon, MoonIcon, ReelIcon, StarIcon, TicketIcon } from "./Icons";

export default function Decor() {
  return (
    <div className="decor" aria-hidden="true">
      <span className="deco d1">
        <ReelIcon />
      </span>
      <span className="deco d2">
        <CarIcon />
      </span>
      <span className="deco d3">
        <StarIcon />
      </span>
      <span className="deco d4">
        <MoonIcon />
      </span>
      <span className="deco d5">
        <ClapperIcon />
      </span>
      <span className="deco d6">
        <TicketIcon />
      </span>
      <span className="deco drive">
        <CarIcon />
      </span>
      <div className="fireflies">
        {Array.from({ length: 6 }, (_, i) => (
          <span className="ff" key={i} />
        ))}
      </div>
    </div>
  );
}
