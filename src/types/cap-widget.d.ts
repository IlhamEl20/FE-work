import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  // biome-ignore lint/style/noNamespace: React JSX augmentation requires a namespace.
  namespace JSX {
    interface IntrinsicElements {
      "cap-widget": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        required?: boolean;
        "data-cap-api-endpoint": string;
        "data-cap-lang"?: string;
      };
    }
  }
}
