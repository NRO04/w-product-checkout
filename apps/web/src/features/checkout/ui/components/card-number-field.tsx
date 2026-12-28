import { TextField } from "#/shared/ui/text-field.tsx";
import { detectCardBrand, formatCardNumber } from "../../domain/card";

const CARD_LOGOS = {
  visa: "/cards/visa_symbol.svg",
  mastercard: "/cards/ma_symbol.svg",
};

export function CardNumberField({
  value,
  error,
  onChange,
}: {
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const brand = detectCardBrand(value);

  return (
    <div>
      <TextField
        label="Card number"
        value={value}
        error={error}
        name="number"
        inputMode="numeric"
        autoComplete="cc-number"
        placeholder="1234 5678 9012 3456"
        endAdornment={
          brand && <img src={CARD_LOGOS[brand]} alt={brand} className="h-11 w-12 object-contain" />
        }
        onChange={(e) => {
          onChange(formatCardNumber(e.target.value));
        }}
      ></TextField>
    </div>
  );
}
