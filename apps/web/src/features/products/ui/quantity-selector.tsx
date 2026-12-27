interface QuantitySelectorProps {
  value: number;
  max: number;
  onChange: (quantity: number) => void;
}

const buttonClasses = "size-12 cursor-pointer text-2xl disabled:cursor-default disabled:text-field";

export function QuantitySelector({ value, max, onChange }: QuantitySelectorProps) {
  return (
    <div
      role="group"
      aria-label="Quantity"
      className="flex items-center rounded-full border border-field"
    >
      <button
        type="button"
        aria-label="Remove one"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        className={buttonClasses}
      >
        −
      </button>
      <span aria-live="polite" className="w-7 text-center font-bold tabular-nums">
        {value}
      </span>
      <button
        type="button"
        aria-label="Add one"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className={buttonClasses}
      >
        +
      </button>
    </div>
  );
}
