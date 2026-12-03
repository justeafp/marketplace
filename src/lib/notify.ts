import { toast } from "sonner";
import type { ReactNode } from "react";

export interface NotifyAction {
  label: string;
  onClick: () => void;
}

export interface NotifyOptions {
  duration?: number;
  action?: NotifyAction;
  description?: ReactNode;
}

export const notify = {
  sukses(pesan: string, opsi?: NotifyOptions) {
    return toast.success(pesan, {
      duration: opsi?.duration ?? 3000,
      action: opsi?.action
        ? {
            label: opsi.action.label,
            onClick: opsi.action.onClick,
          }
        : undefined,
      description: opsi?.description,
    });
  },

  galat(pesan: string, opsi?: NotifyOptions) {
    return toast.error(pesan, {
      duration: opsi?.duration ?? 5000,
      action: opsi?.action
        ? {
            label: opsi.action.label,
            onClick: opsi.action.onClick,
          }
        : undefined,
      description: opsi?.description,
    });
  },

  peringatan(pesan: string, opsi?: NotifyOptions) {
    return toast.warning(pesan, {
      duration: opsi?.duration ?? 4000,
      action: opsi?.action
        ? {
            label: opsi.action.label,
            onClick: opsi.action.onClick,
          }
        : undefined,
      description: opsi?.description,
    });
  },

  info(pesan: string, opsi?: NotifyOptions) {
    return toast.info(pesan, {
      duration: opsi?.duration ?? 3000,
      action: opsi?.action
        ? {
            label: opsi.action.label,
            onClick: opsi.action.onClick,
          }
        : undefined,
      description: opsi?.description,
    });
  },
};
