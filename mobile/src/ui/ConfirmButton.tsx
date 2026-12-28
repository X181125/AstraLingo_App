import { useState } from 'react';
import { Button } from './UI';

type Props = {
  label: string;
  confirm: string;
  cancel?: string;
  disabled?: boolean;
  onConfirm: () => void;
};

export function ConfirmButton({ label, confirm, cancel = 'Hủy', disabled, onConfirm }: Props) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) return <Button secondary label={label} disabled={disabled} onPress={() => setConfirming(true)} />;
  return (
    <>
      <Button secondary label={cancel} disabled={disabled} onPress={() => setConfirming(false)} />
      <Button secondary label={confirm} disabled={disabled} onPress={() => {
        setConfirming(false);
        onConfirm();
      }} />
    </>
  );
}
