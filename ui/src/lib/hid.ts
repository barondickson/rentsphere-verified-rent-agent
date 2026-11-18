/** Housing ID verify policy on a listing or hotel. */
export type HidVerifyMode = 'off' | 'optional' | 'required';

export const HID_VERIFY_MODES: HidVerifyMode[] = ['off', 'optional', 'required'];

export const HID_MODE_LABELS: Record<HidVerifyMode, string> = {
  off: 'Off',
  optional: 'Optional',
  required: 'Required',
};

export const HID_OWNER_COPY =
  'HID is yours. Share when a rental needs trust. Hotels never require it unless that hotel turns verification on.';

/** Default: hotels Off; long-stay / short-let encourage (Optional). */
export function defaultHidVerify(type: string): HidVerifyMode {
  return type === 'hotel' ? 'off' : 'optional';
}

export function resolveHidVerify(
  type: string,
  mode?: HidVerifyMode | null,
): HidVerifyMode {
  return mode ?? defaultHidVerify(type);
}
