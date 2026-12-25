import { useState, type ReactNode } from 'react';

import { AppText, Group, Row, Sheet } from '../ui/components';
import { Choice } from './Choice';

type Props<T> = {
  label: string;
  note?: string;
  options: { value: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
};

/** A settings row that opens its options in a sheet. A tap applies the option and closes. */
export function PickerRow<T extends string | null>({
  label,
  note,
  options,
  value,
  onChange,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Row
        label={label}
        value={options.find((option) => option.value === value)?.label}
        onPress={() => setOpen(true)}
      />
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {note && <AppText color="muted">{note}</AppText>}
        <Group>
          {options.map((option) => (
            <Choice
              key={option.value}
              label={option.label}
              icon={option.icon}
              selected={option.value === value}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
            />
          ))}
        </Group>
      </Sheet>
    </>
  );
}
