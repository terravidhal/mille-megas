import { Check, CircleHelp, Info, TriangleAlert, X } from "lucide-react";

import type { IconProps } from "./prequel-arrow-right";

type SignProps = Pick<IconProps, "className">;

/** Universal signs, kept static so their meaning is read at a glance. */
export const CheckIcon = ({ className }: SignProps) => (
  <Check aria-hidden="true" strokeWidth={2.5} className={className as string | undefined} />
);
export const CloseIcon = ({ className }: SignProps) => (
  <X aria-hidden="true" strokeWidth={2.5} className={className as string | undefined} />
);
export const HelpIcon = ({ className }: SignProps) => (
  <CircleHelp aria-hidden="true" className={className as string | undefined} />
);
export const InfoIcon = ({ className }: SignProps) => (
  <Info aria-hidden="true" className={className as string | undefined} />
);
export const AlertIcon = ({ className }: SignProps) => (
  <TriangleAlert aria-hidden="true" className={className as string | undefined} />
);
