import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

/** Large enough to tap, and 16px text so iPhones don't zoom in. */
export const CONTROL = "h-11 text-base md:text-base";

export function FormRow(props: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={props.id}>{props.label}</Label>
      {props.children}
      {props.error && (
        <p id={`${props.id}-error`} className="text-sm text-destructive">
          {props.error}
        </p>
      )}
    </div>
  );
}

type ChoicesProps = { options: string[][]; blank?: string } & React.ComponentProps<typeof NativeSelect>;

/** Pass `blank` to let people leave it empty. */
export function Choices({ options, blank, ...props }: ChoicesProps) {
  return (
    <NativeSelect {...props} className="w-full [&_select]:h-11 [&_select]:text-base">
      <NativeSelectOption value="" disabled={!blank}>
        {blank ?? "Choose one"}
      </NativeSelectOption>
      {options.map(([value, label]) => (
        <NativeSelectOption key={value} value={value}>
          {label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
